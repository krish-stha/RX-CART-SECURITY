"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Order, RefundStatus, Paginated } from "@/lib/types";
import RefundBadge from "@/components/RefundBadge";
import Button from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";

type AdminRefundOrder = Order & {
  user?: { name: string; email: string };
};

const REFUND_FILTERS = [
  { value: "", label: "All" },
  { value: "REQUESTED", label: "Requested" },
  { value: "APPROVED", label: "Approved" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
];

export default function AdminRefunds() {
  const [data, setData] = useState<Paginated<AdminRefundOrder> | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [acting, setActing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [refundAmounts, setRefundAmounts] = useState<Record<string, string>>({});
  const [refundNotes, setRefundNotes] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    const q = new URLSearchParams({ page: String(page), limit: "10" });
    if (filter) q.set("status", filter);
    api<Paginated<AdminRefundOrder>>(`/orders/refunds?${q.toString()}`)
      .then(setData)
      .catch(() => {});
  }, [page, filter]);

  useEffect(load, [load]);

  const processRefund = async (
    orderId: string,
    action: "approve" | "reject" | "complete",
    totalAmount: number
  ) => {
    setError("");

    // Validate before sending
    if (action === "approve") {
      const amount = Number(refundAmounts[orderId]);
      if (!amount || amount <= 0 || amount > totalAmount) {
        setError(`Enter a valid refund amount between Rs 1 and Rs ${totalAmount.toLocaleString()}`);
        return;
      }
    }
    if (action === "reject" && !refundNotes[orderId]?.trim()) {
      setError("Add a note explaining why the refund is rejected.");
      return;
    }

    setActing(orderId);
    try {
      const body: {
        action: string;
        refundAmount?: number;
        note?: string;
      } = { action };

      if (action === "approve") {
        body.refundAmount = Number(refundAmounts[orderId]);
      }
      if (refundNotes[orderId]?.trim()) {
        body.note = refundNotes[orderId].trim();
      }

      await api(`/orders/${orderId}/refund`, {
        method: "PATCH",
        body,
      });

      setRefundAmounts((p) => ({ ...p, [orderId]: "" }));
      setRefundNotes((p) => ({ ...p, [orderId]: "" }));
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed");
    } finally {
      setActing(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-4">
        {REFUND_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => {
              setFilter(f.value);
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              filter === f.value
                ? "bg-purple-500 text-white"
                : "border border-neutral-300 text-neutral-600 hover:border-purple-400"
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
          <p className="text-4xl">💜</p>
          <p className="mt-4 text-neutral-500">No refund requests.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {data.items.map((o) => {
            const oid = o._id;
            return (
              <li
                key={oid}
                className="overflow-hidden rounded-2xl border border-purple-200 bg-white"
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                      {(o.user?.name ?? "C").charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{o.user?.name ?? "Customer"}</p>
                        <RefundBadge status={(o.refundStatus as RefundStatus) ?? "NONE"} />
                      </div>
                      <p className="text-xs text-neutral-500">{o.user?.email}</p>
                      <p className="mt-1 text-xs text-neutral-400">
                        Order #{oid.slice(-8).toUpperCase()} ·{" "}
                        {formatDateTime(o.createdAt)} · Rs{" "}
                        {o.totalAmount.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {o.refundRequestedAt && (
                    <p className="text-xs text-neutral-400">
                      Requested {formatDateTime(o.refundRequestedAt)}
                    </p>
                  )}
                </div>

                {/* Details */}
                <div className="border-t border-neutral-100 bg-neutral-50 px-5 py-4">
                  {o.refundReason && (
                    <div className="mb-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                        Customer reason
                      </p>
                      <p className="mt-1 text-sm text-neutral-700">
                        {o.refundReason}
                      </p>
                    </div>
                  )}

                  <div className="mb-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-neutral-400">Order total</p>
                      <p className="font-semibold">
                        Rs {o.totalAmount.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-400">Payment</p>
                      <p className="font-semibold capitalize">{o.paymentMethod}</p>
                    </div>
                    {o.refundAmount && (
                      <div>
                        <p className="text-xs text-neutral-400">Approved amount</p>
                        <p className="font-semibold text-purple-600">
                          Rs {o.refundAmount.toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* REQUESTED actions */}
                  {o.refundStatus === "REQUESTED" && (
                    <div className="rounded-xl border border-purple-200 bg-white p-4">
                      <p className="text-sm font-medium text-purple-900">
                        Review refund request
                      </p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div>
                          <label className="text-xs text-neutral-500">
                            Refund amount (Rs)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={o.totalAmount}
                            value={refundAmounts[oid] ?? ""}
                            onChange={(e) =>
                              setRefundAmounts((p) => ({
                                ...p,
                                [oid]: e.target.value,
                              }))
                            }
                            placeholder={`Max Rs ${o.totalAmount.toLocaleString()}`}
                            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-neutral-500">
                            Note to customer
                          </label>
                          <input
                            value={refundNotes[oid] ?? ""}
                            onChange={(e) =>
                              setRefundNotes((p) => ({
                                ...p,
                                [oid]: e.target.value,
                              }))
                            }
                            placeholder="Optional note…"
                            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button
                          loading={acting === oid}
                          onClick={() =>
                            processRefund(oid, "approve", o.totalAmount)
                          }
                        >
                          Approve refund
                        </Button>
                        <Button
                          variant="danger"
                          loading={acting === oid}
                          onClick={() =>
                            processRefund(oid, "reject", o.totalAmount)
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* APPROVED actions */}
                  {o.refundStatus === "APPROVED" && (
                    <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
                      <p className="text-sm font-medium text-sky-800">
                        Refund of Rs {o.refundAmount?.toLocaleString()} approved
                        - confirm once sent to customer.
                      </p>
                      {o.paymentMethod !== "cod" && (
                        <p className="mt-1 text-xs text-sky-600">
                          For eSewa/Khalti: process via your merchant dashboard
                          first, then confirm here.
                        </p>
                      )}
                      {o.paymentMethod === "cod" && (
                        <p className="mt-1 text-xs text-sky-600">
                          COD refund: hand cash or transfer via mobile banking,
                          then confirm here.
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-2">
                        <Button
                          loading={acting === oid}
                          onClick={() =>
                            processRefund(oid, "complete", o.totalAmount)
                          }
                        >
                          Confirm refund sent ✓
                        </Button>
                        <input
                          value={refundNotes[oid] ?? ""}
                          onChange={(e) =>
                            setRefundNotes((p) => ({
                              ...p,
                              [oid]: e.target.value,
                            }))
                          }
                          placeholder="Optional note…"
                          className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* COMPLETED */}
                  {o.refundStatus === "COMPLETED" && (
                    <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                      ✓ Refund of Rs {o.refundAmount?.toLocaleString()} completed
                      {o.refundedAt
                        ? ` on ${formatDateTime(o.refundedAt)}`
                        : ""}
                    </div>
                  )}

                  {/* REJECTED */}
                  {o.refundStatus === "REJECTED" && (
                    <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                      Refund rejected. Note: {o.refundNote ?? "-"}
                    </div>
                  )}
                </div>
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