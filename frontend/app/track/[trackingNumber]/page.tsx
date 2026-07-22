"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import OrderPipeline from "@/components/OrderPipeline";
import { formatDateTime } from "@/lib/format";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

interface TrackingOrder {
  _id: string;
  trackingNumber: string;
  status: string;
  statusHistory: {
    status: string;
    timestamp: string;
    note?: string;
    updatedBy?: { name: string };
  }[];
  totalAmount: number;
  deliveryAddress: string;
  paymentMethod: string;
  paymentStatus: string;
  items: { name: string; quantity: number; unitPrice: number }[];
  createdAt: string;
}

export default function TrackingPage() {
  const { trackingNumber } = useParams<{ trackingNumber: string }>();
  const [order, setOrder] = useState<TrackingOrder | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/orders/track/${trackingNumber}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setOrder(d.data.order);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [trackingNumber]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent inline-block" />
        <p className="mt-4 text-neutral-500">Looking up your order…</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-5xl">📦</div>
        <h1 className="mt-4 text-xl font-semibold">Tracking number not found</h1>
        <p className="mt-2 text-neutral-500">
          Check the number and try again, or{" "}
          <Link href="/contact" className="text-emerald-600 underline underline-offset-4">
            contact support
          </Link>
          .
        </p>
      </div>
    );
  }

  if (!order) return null;

  const STATUS_COLORS: Record<string, string> = {
    PLACED: "bg-amber-100 text-amber-700",
    PAID: "bg-indigo-100 text-indigo-700",
    PROCESSING: "bg-sky-100 text-sky-700",
    SHIPPED: "bg-blue-100 text-blue-700",
    DELIVERED: "bg-emerald-100 text-emerald-700",
    CANCELLED: "bg-red-100 text-red-700",
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      {/* Header */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
              Tracking number
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-neutral-900">
              {order.trackingNumber}
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              Placed {formatDateTime(order.createdAt)}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_COLORS[order.status] ?? "bg-neutral-100 text-neutral-600"}`}>
            {order.status}
          </span>
        </div>
      </div>

      {/* Pipeline */}
      <div className="mt-4 rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="mb-5 font-semibold">Delivery status</h2>
        <OrderPipeline
          status={order.status as any}
          paymentMethod={order.paymentMethod as any}
          statusHistory={order.statusHistory as any}
        />
      </div>

      {/* Timeline */}
      <div className="mt-4 rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="mb-4 font-semibold">Timeline</h2>
        <ol className="relative border-l border-neutral-200 ml-3">
          {[...order.statusHistory].reverse().map((event, idx) => (
            <li key={idx} className="mb-6 ml-6">
              <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs text-white">
                ✓
              </span>
              <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-4 py-3">
                <p className="text-sm font-semibold capitalize">
                  {event.status.replace(/_/g, " ").toLowerCase()}
                </p>
                {event.note && (
                  <p className="mt-0.5 text-sm text-neutral-600">{event.note}</p>
                )}
                <p className="mt-1 text-xs text-neutral-400">
                  {formatDateTime(event.timestamp)}
                  {event.updatedBy?.name && ` · by ${event.updatedBy.name}`}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Order summary */}
      <div className="mt-4 rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="mb-4 font-semibold">Order summary</h2>
        <ul className="space-y-2">
          {order.items.map((item, idx) => (
            <li key={idx} className="flex justify-between text-sm">
              <span className="text-neutral-700">{item.name} × {item.quantity}</span>
              <span className="font-medium">Rs {(item.unitPrice * item.quantity).toLocaleString()}</span>
            </li>
          ))}
          <li className="flex justify-between border-t border-neutral-100 pt-2 text-sm font-semibold">
            <span>Total</span>
            <span>Rs {order.totalAmount.toLocaleString()}</span>
          </li>
        </ul>
        <div className="mt-4 rounded-lg bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
          <p>📍 {order.deliveryAddress}</p>
          <p className="mt-1 capitalize">
            💳 {order.paymentMethod} ·{" "}
            <span className={order.paymentStatus === "PAID" ? "text-emerald-600" : "text-amber-600"}>
              {order.paymentStatus}
            </span>
          </p>
        </div>
      </div>

      {/* Share */}
      <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="text-sm font-medium text-emerald-900">Share tracking link</p>
        <p className="mt-1 text-xs text-emerald-700">
          Anyone with this link can track the order , no login required.
        </p>
        <div className="mt-3 flex gap-2">
          <input
            readOnly
            value={typeof window !== "undefined" ? window.location.href : ""}
            className="flex-1 rounded-md border border-emerald-200 bg-white px-3 py-2 font-mono text-xs text-neutral-700 outline-none"
          />
          <button
            onClick={() => navigator.clipboard.writeText(window.location.href)}
            className="rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-400"
          >
            Copy
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-neutral-400">
        <Link href="/" className="hover:text-emerald-600">RxCart</Link> ·{" "}
        <Link href="/contact" className="hover:text-emerald-600">Contact support</Link>
      </p>
    </div>
  );
}