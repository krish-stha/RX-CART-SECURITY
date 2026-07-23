"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import { Order } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import RequireAuth from "@/components/RequireAuth";

interface AccountStats {
  totalOrders: number;
  totalPrescriptions: number;
  pendingOrders: number;
}

const STATUS_CHIP: Record<string, string> = {
  PLACED: "bg-amber-100 text-amber-700",
  PAID: "bg-indigo-100 text-indigo-700",
  PROCESSING: "bg-sky-100 text-sky-700",
  SHIPPED: "bg-blue-100 text-blue-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
};

function AccountDashboard() {
  const { user, setUser } = useAuth();
  const [stats, setStats] = useState<AccountStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  // Avatar upload state
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [avatarMsg, setAvatarMsg] = useState("");

  useEffect(() => {
    api<{ orders: Order[] }>("/orders/mine")
      .then((d) => {
        const orders = d.orders ?? [];
        setRecentOrders(orders.slice(0, 5));
        setStats({
          totalOrders: orders.length,
          totalPrescriptions: 0,
          pendingOrders: orders.filter((o) =>
            ["PLACED", "PAID", "PROCESSING", "SHIPPED"].includes(o.status)
          ).length,
        });
      })
      .catch(() => {});

    api<{ prescriptions: { id: string }[] }>("/prescriptions/mine")
      .then((d) =>
        setStats((prev) =>
          prev ? { ...prev, totalPrescriptions: d.prescriptions.length } : null
        )
      )
      .catch(() => {});
  }, []);

  // Clicking the avatar always opens the file picker fresh, whether or
  // not one is already set — this is what allows re-upload.
  const openFilePicker = () => {
    if (fileRef.current) {
      fileRef.current.value = ""; // clear so selecting the SAME file again still fires onChange
      fileRef.current.click();
    }
  };

  const uploadAvatar = async (file: File) => {
    setAvatarError("");
    setAvatarMsg("");

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Only JPEG, PNG or WEBP images are allowed.");
      return;
    }
    if (file.size > 300 * 1024) {
      setAvatarError("Image must be under 300 KB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      // POST works for both first upload AND replacing an existing one —
      // the backend always overwrites user.avatar with the new file.
      const data = await api<{ user: typeof user }>("/users/me/avatar", {
        method: "POST",
        formData,
      });
      if (data.user) setUser(data.user);
      setAvatarMsg("Profile picture updated.");
      setTimeout(() => setAvatarMsg(""), 3000);
    } catch (err) {
      setAvatarError(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeAvatar = async () => {
    setAvatarError("");
    setAvatarMsg("");
    try {
      const data = await api<{ user: typeof user }>("/users/me/avatar", {
        method: "DELETE",
      });
      if (data.user) setUser(data.user);
      setAvatarMsg("Profile picture removed.");
      setTimeout(() => setAvatarMsg(""), 3000);
    } catch (err) {
      setAvatarError(err instanceof ApiError ? err.message : "Failed to remove");
    }
  };

  const quickLinks = [
    {
      href: "/account/orders",
      icon: "📦",
      label: "My orders",
      description: "View order history and status",
      color: "bg-emerald-50 border-emerald-200",
      iconBg: "bg-emerald-100",
    },
    {
      href: "/account/prescriptions",
      icon: "💊",
      label: "Prescriptions",
      description: "Upload and track approvals",
      color: "bg-indigo-50 border-indigo-200",
      iconBg: "bg-indigo-100",
    },
    {
      href: "/account/security",
      icon: "🔒",
      label: "Security",
      description: user?.mfaEnabled ? "MFA enabled ✓" : "Enable 2FA for extra security",
      color: user?.mfaEnabled ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200",
      iconBg: user?.mfaEnabled ? "bg-emerald-100" : "bg-amber-100",
    },
    {
      href: "/medicines",
      icon: "🏪",
      label: "Browse medicines",
      description: "Shop our full catalogue",
      color: "bg-sky-50 border-sky-200",
      iconBg: "bg-sky-100",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* Profile header */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-5">
          {/* Avatar with click-to-change */}
          <div className="relative">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadAvatar(file);
              }}
            />
            <button
              type="button"
              onClick={openFilePicker}
              className="group relative block h-20 w-20 rounded-full"
              aria-label="Change profile picture"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt=""
                  className="h-20 w-20 rounded-full border-2 border-emerald-200 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-3xl font-bold text-white">
                  {user?.name.charAt(0).toUpperCase()}
                </div>
              )}
              {/* Hover overlay */}
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/0 text-transparent transition-all group-hover:bg-black/40 group-hover:text-white">
                {uploading ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                )}
              </span>
            </button>
            <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs text-white ring-2 ring-white">
              ✓
            </span>
          </div>

          <div className="flex-1">
            <h1 className="text-2xl font-bold text-neutral-900">
              Welcome back, {user?.name.split(" ")[0]}
            </h1>
            <p className="mt-0.5 text-neutral-500">{user?.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                Customer
              </span>
              {user?.mfaEnabled && (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                  🔒 2FA enabled
                </span>
              )}
              {/* Change / remove photo links */}
              <button
                onClick={openFilePicker}
                className="text-xs font-medium text-neutral-500 hover:text-neutral-900 hover:underline"
              >
                Change photo
              </button>
              {user?.avatar && (
                <button
                  onClick={removeAvatar}
                  className="text-xs font-medium text-red-500 hover:text-red-700 hover:underline"
                >
                  Remove photo
                </button>
              )}
            </div>
            {avatarError && (
              <p className="mt-1.5 text-xs text-red-600">{avatarError}</p>
            )}
            {avatarMsg && (
              <p className="mt-1.5 text-xs text-emerald-600">✓ {avatarMsg}</p>
            )}
          </div>

          {!user?.mfaEnabled && (
            <Link
              href="/account/security"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-100"
            >
              Enable 2FA →
            </Link>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="mt-5 grid grid-cols-3 gap-4">
        {[
          { label: "Total orders", value: stats?.totalOrders ?? "—", icon: "📦", href: "/account/orders", color: "text-emerald-600" },
          { label: "Active orders", value: stats?.pendingOrders ?? "—", icon: "🚚", href: "/account/orders", color: "text-sky-600" },
          { label: "Prescriptions", value: stats?.totalPrescriptions ?? "—", icon: "💊", href: "/account/prescriptions", color: "text-indigo-600" },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl border border-neutral-200 bg-white p-5 hover:border-emerald-300 hover:shadow-sm transition-all">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{s.icon}</span>
              <div>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-neutral-500">{s.label}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick links */}
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {quickLinks.map((link) => (
          <Link key={link.href} href={link.href} className={`rounded-2xl border p-4 transition-all hover:shadow-sm ${link.color}`}>
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${link.iconBg}`}>
              {link.icon}
            </span>
            <p className="mt-3 font-semibold text-neutral-900">{link.label}</p>
            <p className="mt-0.5 text-xs text-neutral-500">{link.description}</p>
          </Link>
        ))}
      </div>

      {/* Recent orders */}
      <div className="mt-5 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-neutral-900">Recent orders</h2>
          <Link href="/account/orders" className="text-sm text-emerald-600 hover:underline">
            View all →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-3xl">📦</p>
            <p className="mt-3 text-sm text-neutral-500">No orders yet</p>
            <Link href="/medicines" className="mt-3 inline-block rounded-full bg-emerald-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-400">
              Browse medicines
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-neutral-100">
            {recentOrders.map((order) => (
              <li key={order._id}>
                <Link href={`/account/orders/${order._id}`} className="flex items-center justify-between gap-4 py-3 hover:bg-neutral-50 rounded-lg px-2 -mx-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-neutral-900">
                      {order.items.map((i) => i.name).join(", ")}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-400">
                      {formatDateTime(order.createdAt)} · Rs {order.totalAmount.toLocaleString()}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CHIP[order.status] ?? "bg-neutral-100 text-neutral-600"}`}>
                    {order.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!user?.mfaEnabled && (
        <div className="mt-5 flex items-start gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <span className="text-2xl">⚠️</span>
          <div className="flex-1">
            <p className="font-medium text-amber-900">
              Your account has two-factor authentication disabled
            </p>
            <p className="mt-1 text-sm text-amber-700">
              Enable 2FA to add an extra layer of security. It takes less than a minute.
            </p>
          </div>
          <Link href="/account/security" className="shrink-0 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-400">
            Enable now
          </Link>
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <RequireAuth roles={["customer"]}>
      <AccountDashboard />
    </RequireAuth>
  );
}