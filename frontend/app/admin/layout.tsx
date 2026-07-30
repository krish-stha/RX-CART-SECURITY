"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import RequireAuth from "@/components/RequireAuth";

const tabs = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/medicines", label: "Medicines" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/refunds", label: "Refunds" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/ip-access", label: "IP access" },
  { href: "/admin/security-alerts", label: "Security alerts" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <RequireAuth roles={["admin"]}>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <nav className="mt-6 flex flex-wrap gap-1 border-b border-neutral-200">
          {tabs.map((t) => {
            const active =
              t.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-emerald-500 text-emerald-600"
                    : "border-transparent text-neutral-500 hover:text-neutral-900"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="py-8">{children}</div>
      </div>
    </RequireAuth>
  );
}