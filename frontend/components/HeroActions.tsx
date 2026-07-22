"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function HeroActions() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="h-12 w-64 animate-pulse rounded-lg bg-white/10" />;
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Link
        href="/medicines"
        className="rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-400"
      >
        Browse medicines
      </Link>

      {user ? (
        <Link
          href={
            user.role === "admin"
              ? "/admin"
              : user.role === "pharmacist"
              ? "/pharmacist"
              : "/account"
          }
          className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-100"
        >
          Go to dashboard
        </Link>
      ) : (
        <Link
          href="/register"
          className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-100"
        >
          Create account
        </Link>
      )}
    </div>
  );
}