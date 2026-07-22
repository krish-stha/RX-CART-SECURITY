"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import RequireAuth from "@/components/RequireAuth";
import BackButton from "@/components/BackButton";
import { api } from "@/lib/api";
import { Order } from "@/lib/types";
import StatusBadge from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/format";

function OrderHistory() {
  const params = useSearchParams();
  const placed = params.get("placed");
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    api<{ orders: Order[] }>("/orders/mine")
      .then((d) => setOrders(d.orders))
      .catch(() => setOrders([]));
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <BackButton />
      <h1 className="text-2xl font-semibold tracking-tight">Orders</h1>

      {placed && (
        <p className="mt-4 rounded-md bg-neutral-900 px-4 py-3 text-sm text-white">
          Order placed successfully. Prescription items ship after payment is
          confirmed.
        </p>
      )}

      {orders === null ? (
        <div className="mt-8 h-48 animate-pulse rounded-xl bg-neutral-100" />
      ) : orders.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-neutral-500">No orders yet.</p>
          <Link
            href="/medicines"
            className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
          >
            Browse medicines
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((o) => (
            <li key={o._id}>
              <Link
                href={`/account/orders/${o._id}`}
                className={`block rounded-xl border p-5 transition-colors hover:border-neutral-900 hover:shadow-sm ${
                  placed === o._id ? "border-neutral-900" : "border-neutral-200"
                }`}
              >
                {/* ── Header row ── */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-neutral-400">
                      {formatDateTime(o.createdAt)}
                    </p>
                    <p className="mt-1 text-sm text-neutral-500">
                      Order #{o._id.slice(-8)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <StatusBadge status={o.status} />

                    {o.paymentStatus === "PAID" && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Paid · {o.paymentMethod}
                      </span>
                    )}

                    {o.paymentStatus === "UNPAID" &&
                      o.paymentMethod !== "cod" && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                          Payment pending
                        </span>
                      )}
                  </div>
                </div>

                {/* ── Items list ── */}
                <ul className="mt-4 space-y-1.5 border-t border-neutral-100 pt-4">
                  {o.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between text-sm">
                      <span>
                        {item.name}{" "}
                        <span className="text-neutral-400">
                          × {item.quantity}
                        </span>
                      </span>
                      <span className="text-neutral-600">
                        Rs {(item.unitPrice * item.quantity).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* ── Footer row ── */}
                <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-4">
                  <span className="text-xs text-neutral-500">
                    {o.deliveryAddress}
                  </span>
                  <span className="font-semibold">
                    Rs {o.totalAmount.toLocaleString()}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <RequireAuth roles={["customer"]}>
      <Suspense>
        <OrderHistory />
      </Suspense>
    </RequireAuth>
  );
}