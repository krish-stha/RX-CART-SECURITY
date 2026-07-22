"use client";

import Link from "next/link";
import { useSettings } from "@/context/SettingsContext";

export default function Footer() {
  const s = useSettings();

  const columns = [
    {
      title: "Shop",
      links: [
        { href: "/medicines", label: "All medicines" },
        { href: "/medicines?rx=false", label: "Over-the-counter" },
        { href: "/medicines?rx=true", label: "Prescription" },
      ],
    },
    {
      title: "Company",
      links: [
        { href: "/about", label: "About us" },
        { href: "/contact", label: "Contact us" },
        { href: "/terms", label: "Terms & conditions" },
        { href: "/privacy", label: "Privacy policy" },
      ],
    },
    {
      title: "Account",
      links: [
        { href: "/account", label: "My account" },
        { href: "/account/orders", label: "My orders" },
        { href: "/account/prescriptions", label: "My prescriptions" },
      ],
    },
  ];

  return (
    <footer className="mt-16 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              {s.logo ? (
                <img src={s.logo} alt="" className="h-7 w-7 rounded-md object-cover" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-sm font-bold text-white">
                  R
                </span>
              )}
              <span className="font-semibold">{s.companyName}</span>
            </div>
            <p className="mt-3 text-sm text-neutral-500">{s.tagline}</p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Delivery 24/7
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-medium">{col.title}</h3>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-sm text-neutral-500 transition-colors hover:text-neutral-900"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-neutral-200 pt-6 text-xs text-neutral-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {s.companyName}. Prescription medicines
            require pharmacist approval.
          </p>
          <p>
            {s.supportEmail} · {s.supportPhone}
          </p>
        </div>
      </div>
    </footer>
  );
}