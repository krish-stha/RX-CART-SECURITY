"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Medicine, Category, Paginated } from "@/lib/types";
import MedicineCard from "@/components/MedicineCard";
import Button from "@/components/ui/Button";
import BackButton from "@/components/BackButton";

function Catalog() {
  const router = useRouter();
  const params = useSearchParams();

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";
  const rx = params.get("rx") ?? "";
  const page = Number(params.get("page") ?? "1");

  const [searchInput, setSearchInput] = useState(search);

  // Sync local input when URL search param changes
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const setParam = useCallback(
    (updates: Record<string, string>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if (!("page" in updates)) next.delete("page");
      router.push(`/medicines?${next.toString()}`);
    },
    [params, router]
  );

  useEffect(() => {
    api<{ categories: Category[] }>("/categories")
      .then((d) => setCategories(d.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const query = new URLSearchParams({ page: String(page), limit: "12" });
    if (search) query.set("search", search);
    if (category) query.set("category", category);
    if (rx) query.set("rx", rx);

    api<Paginated<Medicine>>(`/medicines?${query.toString()}`)
      .then((d) => {
        setMedicines(d.items);
        setPages(d.pages);
        setTotal(d.total);
      })
      .catch(() => setMedicines([]))
      .finally(() => setLoading(false));
  }, [search, category, rx, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== search) setParam({ search: searchInput });
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput, search, setParam]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <BackButton />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Medicines</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {loading ? "Loading…" : `${total} products`}
          </p>
        </div>
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by name or generic…"
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none placeholder:text-neutral-400 focus:border-emerald-500 sm:w-72"
        />
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {/* All categories */}
        <button
          onClick={() => setParam({ category: "" })}
          className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
            !category
              ? "border-emerald-500 bg-emerald-500 text-white"
              : "border-neutral-300 text-neutral-700 hover:border-emerald-500"
          }`}
        >
          All
        </button>

        {/* Category buttons */}
        {categories.map((c) => (
          <button
            key={c._id}
            onClick={() => setParam({ category: c.slug })}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              category === c.slug
                ? "border-emerald-500 bg-emerald-500 text-white"
                : "border-neutral-300 text-neutral-700 hover:border-emerald-500"
            }`}
          >
            {c.name}
          </button>
        ))}

        <span className="mx-2 h-5 w-px bg-neutral-200" />

        {/* Rx type buttons */}
        {[
  { value: "", label: "All types" },
  { value: "false", label: "Over-the-counter" },
  { value: "true", label: "Prescription" },
].map((opt) => (
  <button
    key={opt.value}
    onClick={() => setParam({ rx: opt.value })}
    className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
      rx === opt.value
        ? opt.value === "true"
          ? "border-indigo-500 bg-indigo-500 text-white"
          : "border-emerald-500 bg-emerald-500 text-white"
        : "border-neutral-300 text-neutral-700 hover:border-emerald-500"
    }`}
  >
    {opt.label}
  </button>
))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-neutral-100" />
          ))}
        </div>
      ) : medicines.length === 0 ? (
        <p className="py-24 text-center text-neutral-500">
          No medicines match your filters.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {medicines.map((m) => (
            <MedicineCard key={m._id} medicine={m} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setParam({ page: String(page - 1) })}
          >
            Previous
          </Button>
          <span className="px-3 text-sm text-neutral-500">
            Page {page} of {pages}
          </span>
          <Button
            variant="outline"
            disabled={page >= pages}
            onClick={() => setParam({ page: String(page + 1) })}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

export default function MedicinesPage() {
  return (
    <Suspense>
      <Catalog />
    </Suspense>
  );
}