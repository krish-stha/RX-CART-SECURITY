"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import Button from "@/components/ui/Button";
import { CartIcon } from "@/components/icons";

export default function Navbar() {
  const { user, loading, logout, cartCount } = useAuth();
  const settings = useSettings();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [bump, setBump] = useState(false);
  const prevCount = useRef(cartCount);

  // Trigger bounce animation whenever cartCount increases
  useEffect(() => {
    if (cartCount > prevCount.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 400);
      prevCount.current = cartCount;
      return () => clearTimeout(t);
    }
    prevCount.current = cartCount;
  }, [cartCount]);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    router.push("/login");
    router.refresh();
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = search.trim();
    if (trimmed) {
      router.push(`/medicines?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/medicines");
    }
  };

  const dashboardHref =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "pharmacist"
      ? "/pharmacist"
      : "/account";

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          {settings.logo ? (
            <img
              src={settings.logo}
              alt=""
              className="h-8 w-8 rounded-lg object-cover"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-sm font-bold text-white">
              {settings.companyName.charAt(0)}
            </span>
          )}
          <span className="hidden text-lg font-semibold tracking-tight sm:block">
            {settings.companyName}
          </span>
        </Link>

        {/* Search */}
        <form onSubmit={submitSearch} className="hidden flex-1 md:block">
          <div className="relative max-w-md">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicines…"
              autoComplete="off"
              suppressHydrationWarning
              className="w-full rounded-md border border-neutral-300 px-3 py-1.5 pr-8 text-sm outline-none focus:border-emerald-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  router.push("/medicines");
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-900"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </form>

        {/* Nav */}
        <nav className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link
            href="/medicines"
            className="rounded-md px-3 py-2 text-sm text-neutral-600 hover:bg-emerald-50 hover:text-emerald-700"
          >
            Medicines
          </Link>

          {/* Cart icon with animated badge */}
          {(!user || user.role === "customer") && (
            <Link
              href="/cart"
              aria-label="Cart"
              className="relative rounded-md p-2 text-neutral-600 hover:bg-emerald-50 hover:text-emerald-600"
            >
              {/* Bounce animation on the whole icon+badge wrapper */}
              <span
                className={`inline-flex transition-transform ${
                  bump ? "scale-125" : "scale-100"
                }`}
                style={{ transitionDuration: "200ms" }}
              >
                <CartIcon />
              </span>

              {/* Badge — only show when count > 0 */}
              {cartCount > 0 && (
                <span
                  className={`absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white transition-transform ${
                    bump ? "scale-125" : "scale-100"
                  }`}
                  style={{ transitionDuration: "200ms" }}
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
          )}

          {loading ? (
            <div className="h-8 w-20 animate-pulse rounded-md bg-neutral-100" />
          ) : user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-neutral-100"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt=""
                    className="h-8 w-8 rounded-full border border-neutral-200 object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-xs font-semibold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:block">{user.name.split(" ")[0]}</span>
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-lg"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  <div className="border-b border-neutral-100 px-4 py-3">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-neutral-500">{user.email}</p>
                  </div>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                  >
                    Dashboard
                  </Link>
                  {user.role === "customer" && (
                    <Link
                      href="/account/security"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50"
                    >
                      Security
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="block w-full px-4 py-2.5 text-left text-sm text-neutral-700 hover:bg-neutral-50"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-md px-3 py-2 text-sm text-neutral-600 hover:text-neutral-900"
              >
                Sign in
              </Link>
              <Link href="/register">
                <Button className="h-9">Create account</Button>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}