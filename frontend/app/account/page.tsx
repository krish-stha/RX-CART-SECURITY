"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import { Order, Prescription, User } from "@/lib/types";
import StatusBadge from "@/components/StatusBadge";
import Badge from "@/components/ui/Badge";
import { CameraIcon } from "@/components/icons";
import { formatDate } from "@/lib/format";

function AccountOverview() {
  const { user, setUser } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [avatarError, setAvatarError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<{ orders: Order[] }>("/orders/mine")
      .then((d) => setOrders(d.orders))
      .catch(() => {});
    api<{ prescriptions: Prescription[] }>("/prescriptions/mine")
      .then((d) => setPrescriptions(d.prescriptions))
      .catch(() => {});
  }, []);

  const uploadAvatar = async (file: File) => {
    setAvatarError("");
    if (file.size > 300 * 1024) {
      setAvatarError("Image must be under 300 KB.");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const data = await api<{ user: User }>("/users/me/avatar", {
        method: "POST",
        formData,
      });
      setUser(data.user);
    } catch (err) {
      setAvatarError(
        err instanceof ApiError ? err.message : "Upload failed"
      );
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const cards = [
    {
      href: "/account/orders",
      title: "Orders",
      value: orders.length,
      hint: "View history and status",
    },
    {
      href: "/account/prescriptions",
      title: "Prescriptions",
      value: prescriptions.length,
      hint: "Upload and track approvals",
    },
    {
      href: "/account/security",
      title: "Security",
      value: user?.mfaEnabled ? "MFA on" : "MFA off",
      hint: "Two-factor authentication",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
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
            onClick={() => fileRef.current?.click()}
            className="group relative"
            aria-label="Change profile picture"
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt=""
                className="h-16 w-16 rounded-full border border-neutral-200 object-cover"
              />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-900 text-xl font-semibold text-white">
                {user?.name.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 shadow-sm transition-colors group-hover:text-neutral-900">
              {uploading ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-neutral-900 border-t-transparent" />
              ) : (
                <CameraIcon />
              )}
            </span>
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Hi, {user?.name.split(" ")[0]}
            </h1>
            <p className="mt-0.5 text-sm text-neutral-500">{user?.email}</p>
          </div>
        </div>
        {user?.mfaEnabled ? (
          <Badge tone="dark">Account protected</Badge>
        ) : (
          <Link href="/account/security">
            <Badge tone="outline">Enable MFA →</Badge>
          </Link>
        )}
      </div>

      {avatarError && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {avatarError}
        </p>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="rounded-xl border border-neutral-200 p-5 transition-colors hover:border-neutral-900"
          >
            <p className="text-sm text-neutral-500">{c.title}</p>
            <p className="mt-1 text-2xl font-semibold">{c.value}</p>
            <p className="mt-2 text-xs text-neutral-400">{c.hint}</p>
          </Link>
        ))}
      </div>

      {orders.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">Recent orders</h2>
            <Link
              href="/account/orders"
              className="text-sm text-neutral-500 hover:text-neutral-900"
            >
              View all
            </Link>
          </div>
          <ul className="divide-y divide-neutral-100 rounded-xl border border-neutral-200">
            {orders.slice(0, 3).map((o) => (
              <li
                key={o._id}
                className="flex items-center justify-between px-5 py-4"
              >
                <div>
                  <p className="text-sm font-medium">
                    {o.items.map((i) => i.name).join(", ")}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {formatDate(o.createdAt)} · Rs{" "}
                    {o.totalAmount.toLocaleString()}
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <RequireAuth roles={["customer"]}>
      <AccountOverview />
    </RequireAuth>
  );
}