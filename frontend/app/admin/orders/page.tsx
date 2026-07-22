"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Order, OrderStatus, Paginated, StatusEvent, PaymentMethod } from "@/lib/types";
import OrderPipeline from "@/components/OrderPipeline";
import Button from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";

type AdminOrder = Order & {
  user?: { name: string; email: string };
  statusHistory?: StatusEvent[];
  paymentMethod?: PaymentMethod;
  trackingNumber?: string;
};

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "PLACED", label: "Placed" },
  { value: "PAID", label: "Paid" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

const COD_NEXT: Record<string, { status: OrderStatus; label: string }[]> = {
  PLACED: [{ status: "PROCESSING", label: "Start processing" }],
  PROCESSING: [{ status: "SHIPPED", label: "Mark as shipped" }],
  SHIPPED: [{ status: "DELIVERED", label: "Mark delivered (cash collected)" }],
};

const ONLINE_NEXT: Record<string, { status: OrderStatus; label: string }[]> = {
  PLACED: [],
  PAID: [{ status: "PROCESSING", label: "Start processing" }],
  PROCESSING: [{ status: "SHIPPED", label: "Mark as shipped" }],
  SHIPPED: [{ status: "DELIVERED", label: "Mark delivered" }],
};

const STATUS_CHIP: Record<string, string> = {
  PLACED: "bg-amber-100 text-amber-700",
  PAID: "bg-indigo-100 text-indigo-700",
  PROCESSING: "bg-sky-100 text-sky-700",
  SHIPPED: "bg-blue-100 text-blue-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function AdminOrders() {
  const [data, setData] = useState<Paginated<AdminOrder> | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [acting, setActing] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const q = new URLSearchParams({ page: String(page), limit: "10" });
    if (filter) q.set("status", filter);
    api<Paginated<AdminOrder>>(`/orders?${q.toString()}`)
      .then(setData)
      .catch(() => {});
  }, [page, filter]);

  useEffect(load, [load]);

  const advance = async (orderId: string, status: OrderStatus) => {
    setError("");
    setActing(orderId);
    try {
      await api(`/orders/${orderId}/status`, {
        method: "PATCH",
        body: {
          status,
          note: noteInputs[orderId] || undefined,
        },
      });
      setNoteInputs((p) => ({ ...p, [orderId]: "" }));
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Update failed");
    } finally {
      setActing(null);
    }
  };

  const cancelAdmin = async (orderId: string) => {
    const reason = window.prompt("Cancellation reason (optional):");
    if (reason === null) return;
    setActing(orderId);
    try {
      await api(`/orders/${orderId}/cancel-admin`, {
        method: "POST",
        body: { reason: reason || undefined },
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Cancel failed");
    } finally {
      setActing(null);
    }
  };

  return (
    <div>
      {/* ── Filter tabs ── */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-4">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => { setFilter(f.value); setPage(1); }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              filter === f.value
                ? "bg-emerald-500 text-white"
                : "border border-neutral-300 text-neutral-600 hover:border-emerald-500 hover:text-emerald-600"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="my-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {data === null ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-neutral-100" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-neutral-500">No orders found.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {data.items.map((o) => {
            const isOpen = expanded === o._id;
            const isCod = o.paymentMethod === "cod";
            const nextActions = isCod
              ? COD_NEXT[o.status] ?? []
              : ONLINE_NEXT[o.status] ?? [];
            const canCancel = !["DELIVERED", "CANCELLED", "SHIPPED"].includes(o.status);

            return (
              <li
                key={o._id}
                className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                {/* ── Collapsed summary ── */}
                <button
                  onClick={() => setExpanded(isOpen ? null : o._id)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-sm font-bold text-white">
                    {(o.user?.name ?? "C").charAt(0).toUpperCase()}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">
                        {o.user?.name ?? "Customer"}
                      </p>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CHIP[o.status] ?? "bg-neutral-100 text-neutral-600"}`}>
                        {o.status}
                      </span>
                      {o.paymentStatus === "PAID" && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-600">
                          Paid
                        </span>
                      )}
                      {o.prescription && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600">
                          Rx
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-neutral-400">
                      #{o._id.slice(-8).toUpperCase()} · {formatDateTime(o.createdAt)} · {o.paymentMethod?.toUpperCase()}
                      {o.trackingNumber && ` · ${o.trackingNumber}`}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-neutral-600">
                      {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <p className="text-lg font-bold">
                      Rs {o.totalAmount.toLocaleString()}
                    </p>
                    <svg
                      className={`h-4 w-4 text-neutral-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                </button>

                {/* ── Expanded detail ── */}
                {isOpen && (
                  <div className="space-y-5 border-t border-neutral-100 px-5 pb-6 pt-5">

                    {/* Pipeline */}
                    <div>
                      <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-neutral-400">
                        Order pipeline
                      </p>
                      <OrderPipeline
                        status={o.status}
                        paymentMethod={o.paymentMethod}
                        statusHistory={o.statusHistory}
                      />
                    </div>

                    {/* Tracking number */}
                    {o.trackingNumber && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                            Tracking number
                          </p>
                          <p className="mt-0.5 font-mono text-lg font-bold tracking-wider text-neutral-900">
                            {o.trackingNumber}
                          </p>
                        </div>
                        <a
                          href={`/track/${o.trackingNumber}`}
                          target="_blank"
                          rel="noopener"
                          className="rounded-md bg-emerald-500 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-400"
                        >
                          View public tracking page →
                        </a>
                      </div>
                    )}

                    {/* Items + customer info */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-neutral-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                          Items
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {o.items.map((item, idx) => (
                            <li key={idx} className="flex justify-between text-sm">
                              <span className="text-neutral-700">
                                {item.name} × {item.quantity}
                              </span>
                              <span className="font-medium">
                                Rs {(item.unitPrice * item.quantity).toLocaleString()}
                              </span>
                            </li>
                          ))}
                          <li className="flex justify-between border-t border-neutral-200 pt-2 text-sm font-semibold">
                            <span>Total</span>
                            <span>Rs {o.totalAmount.toLocaleString()}</span>
                          </li>
                        </ul>
                      </div>

                      <div className="rounded-xl bg-neutral-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                          Customer
                        </p>
                        <p className="mt-2 text-sm font-medium">{o.user?.name}</p>
                        <p className="text-sm text-neutral-500">{o.user?.email}</p>
                        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-neutral-400">
                          Delivery address
                        </p>
                        <p className="mt-1 text-sm text-neutral-600">
                          {o.deliveryAddress}
                        </p>
                      </div>
                    </div>

                    {/* Payment */}
                    <div className="rounded-xl bg-neutral-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                        Payment
                      </p>
                      <div className="mt-2 flex flex-wrap gap-x-8 gap-y-1 text-sm">
                        <div>
                          <span className="text-neutral-500">Method: </span>
                          <span className="font-medium capitalize">{o.paymentMethod}</span>
                        </div>
                        <div>
                          <span className="text-neutral-500">Status: </span>
                          <span
                            className={`font-medium ${
                              o.paymentStatus === "PAID"
                                ? "text-emerald-600"
                                : "text-amber-600"
                            }`}
                          >
                            {o.paymentStatus}
                          </span>
                        </div>
                      </div>
                      {isCod && o.status !== "DELIVERED" && (
                        <p className="mt-2 text-xs text-amber-600">
                          COD - payment confirmed automatically when marked delivered.
                        </p>
                      )}
                    </div>

                    {/* Advance panel */}
                    {(nextActions.length > 0 || canCancel) && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                        <p className="text-sm font-semibold text-emerald-900">
                          Advance order
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-700">
                          Add an optional note before advancing the status.
                        </p>
                        <input
                          value={noteInputs[o._id] ?? ""}
                          onChange={(e) =>
                            setNoteInputs((p) => ({ ...p, [o._id]: e.target.value }))
                          }
                          placeholder="Note (e.g. Dispatched via Daraz Express)…"
                          className="mt-3 w-full rounded-md border border-emerald-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                        />
                        <div className="mt-3 flex flex-wrap gap-2">
                          {nextActions.map((a) => (
                            <Button
                              key={a.status}
                              loading={acting === o._id}
                              onClick={() => advance(o._id, a.status)}
                            >
                              {a.label}
                            </Button>
                          ))}
                          {canCancel && (
                            <Button
                              variant="danger"
                              loading={acting === o._id}
                              onClick={() => cancelAdmin(o._id)}
                            >
                              Cancel order
                            </Button>
                          )}
                        </div>
                        {o.status === "PLACED" && !isCod && (
                          <p className="mt-2 text-xs text-emerald-700">
                            Waiting for customer to complete online payment before
                            processing can begin.
                          </p>
                        )}
                      </div>
                    )}

                    {o.status === "DELIVERED" && (
                      <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                        ✓ Order fully completed.
                        {isCod && " Cash collected on delivery."}
                      </div>
                    )}

                    {o.status === "CANCELLED" && (
                      <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                        Order cancelled.
                        {o.cancelReason && ` Reason: ${o.cancelReason}`}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {data && data.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="px-3 text-sm text-neutral-500">
            Page {page} of {data.pages}
          </span>
          <Button
            variant="outline"
            disabled={page >= data.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}