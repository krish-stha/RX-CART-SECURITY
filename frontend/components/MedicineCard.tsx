"use client";

import Link from "next/link";
import { Medicine } from "@/lib/types";

export default function MedicineCard({ medicine }: { medicine: Medicine }) {
  const isRx = medicine.requiresPrescription;

  return (
    <Link
      href={`/medicines/${medicine.slug}`}
      className={`group flex flex-col overflow-hidden rounded-xl border transition-all hover:shadow-md ${
        isRx
          ? "border-indigo-200 hover:border-indigo-500"
          : "border-neutral-200 hover:border-neutral-900"
      }`}
    >
      {/* ── Image area ── */}
      <div className="relative aspect-square overflow-hidden bg-neutral-50">
        {medicine.imageUrl ? (
          <img
            src={medicine.imageUrl}
            alt={medicine.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div
            className={`flex h-full items-center justify-center text-5xl font-semibold ${
              isRx ? "bg-indigo-50 text-indigo-200" : "bg-neutral-50 text-neutral-200"
            }`}
          >
            {medicine.name.charAt(0)}
          </div>
        )}

        {/* ── Top-left badge ── */}
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
            isRx
              ? "bg-indigo-600 text-white"
              : "bg-emerald-500 text-white"
          }`}
        >
          {isRx ? "Rx" : "OTC"}
        </span>

        {/* Out of stock overlay */}
        {medicine.stock === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
              Out of stock
            </span>
          </div>
        )}
      </div>

      {/* ── Card body ── */}
      <div
        className={`flex flex-1 flex-col p-4 ${
          isRx ? "bg-indigo-50/30" : "bg-white"
        }`}
      >
        {/* Category */}
        <span
          className={`text-xs font-medium uppercase tracking-wide ${
            isRx ? "text-indigo-500" : "text-neutral-400"
          }`}
        >
          {medicine.category?.name}
        </span>

        {/* Name */}
        <h3 className="mt-1 font-medium leading-snug text-neutral-900 group-hover:underline">
          {medicine.name}
        </h3>

        {/* Generic name */}
        <p className="mt-0.5 text-sm text-neutral-500">{medicine.genericName}</p>

        {/* Rx notice */}
        {isRx && (
          <p className="mt-2 flex items-center gap-1 text-xs text-indigo-600">
            <svg
              className="h-3.5 w-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10.5 20.5 3.5 13.5a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7Z" />
              <path d="m8.5 8.5 7 7" />
            </svg>
            Prescription required
          </p>
        )}

        {/* Price + form */}
        <div className="mt-auto flex items-end justify-between pt-4">
          <p className="text-lg font-semibold text-neutral-900">
            Rs {medicine.price.toLocaleString()}
          </p>
          <span
            className={`rounded-full px-2 py-0.5 text-xs capitalize ${
              isRx
                ? "bg-indigo-100 text-indigo-700"
                : "bg-neutral-100 text-neutral-600"
            }`}
          >
            {medicine.dosageForm}
          </span>
        </div>
      </div>

      {/* ── Bottom accent strip ── */}
      <div
        className={`h-1 w-full ${
          isRx ? "bg-indigo-500" : "bg-emerald-400"
        }`}
      />
    </Link>
  );
}