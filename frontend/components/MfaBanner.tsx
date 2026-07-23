"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function MfaBanner() {
  const { user, loading } = useAuth();

  // Only show for logged-in customers with MFA disabled
  if (loading || !user || user.role !== "customer" || user.mfaEnabled) {
    return null;
  }

  return (
    <div className="sticky top-16 z-30 border-b border-amber-200 bg-amber-50">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-base">
            🔒
          </span>
          <div>
            <p className="text-sm font-semibold text-amber-900">
              Your account is not fully secured
            </p>
            <p className="text-xs text-amber-700">
              Two-factor authentication is disabled. Enable it to protect your
              account and medical data.
            </p>
          </div>
        </div>
        <Link
          href="/account/security"
          className="shrink-0 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-400"
        >
          Enable 2FA →
        </Link>
      </div>
    </div>
  );
}