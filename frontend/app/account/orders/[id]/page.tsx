"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import RequireAuth from "@/components/RequireAuth";
import BackButton from "@/components/BackButton";
import OrderPipeline from "@/components/OrderPipeline";
import RefundBadge from "@/components/RefundBadge";
import Button from "@/components/ui/Button";
import { api, ApiError } from "@/lib/api";
import { Order, Prescription, RefundStatus } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { useSettings } from "@/context/SettingsContext";

type PayMethod = "cod" | "esewa" | "khalti";
const ACCEPTED = "image/jpeg,image/png,image/webp,application/pdf";
const MAX_SIZE = 5 * 1024 * 1024;

const STATUS_CHIP: Record<string, string> = {
  PLACED: "bg-amber-100 text-amber-700",
  PAID: "bg-indigo-100 text-indigo-700",
  PROCESSING: "bg-sky-100 text-sky-700",
  SHIPPED: "bg-blue-100 text-blue-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
};

const LOCKED_PHONE_STATUSES = ["SHIPPED", "DELIVERED", "CANCELLED"];

interface DetailOrder extends Order {
  prescription?: {
    _id: string;
    status: string;
    originalName?: string;
    authorizedMedicines?: { id: string; name?: string }[];
  };
}

function OrderDetail() {
  const params = useParams();
  const orderId = params.id as string;
  const settings = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);

  const [order, setOrder] = useState<DetailOrder | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [approvedPrescriptions, setApprovedPrescriptions] = useState<Prescription[]>([]);
  const [method, setMethod] = useState<PayMethod>("esewa");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [selectedRxIds, setSelectedRxIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploadErr, setUploadErr] = useState("");
  const [copied, setCopied] = useState(false);
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [requestingRefund, setRequestingRefund] = useState(false);
  const [refundError, setRefundError] = useState("");

  // Contact phone editing state — defaults to "" since `order` is null on
  // first render. The actual value is populated when "Edit" is clicked.
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);

  const load = () => {
    api<{ order: DetailOrder }>(`/orders/${orderId}`)
      .then((d) => setOrder(d.order))
      .catch(() => setNotFound(true));
  };

  useEffect(() => {
    if (!orderId) return;
    load();
    api<{ prescriptions: Prescription[] }>("/prescriptions/mine")
      .then((d) =>
        setApprovedPrescriptions(
          d.prescriptions.filter((p) => p.status === "APPROVED")
        )
      )
      .catch(() => {});
  }, [orderId]);

  const rxItems = (order?.items ?? []).filter((i) => {
    const med = typeof i.medicine === "object" ? i.medicine : null;
    return med && (med as { requiresPrescription?: boolean }).requiresPrescription;
  });

  const startEditingPhone = () => {
    setPhoneInput(order?.contactPhone ?? "");
    setPhoneError("");
    setEditingPhone(true);
  };

  const savePhone = async () => {
    if (!order) return;
    setPhoneError("");
    const cleaned = phoneInput.trim();
    if (!/^(\+977)?[9][6-9]\d{8}$/.test(cleaned)) {
      setPhoneError("Enter a valid Nepal mobile number (e.g. 9812345678).");
      return;
    }
    setSavingPhone(true);
    try {
      await api(`/orders/${order._id}/phone`, {
        method: "PATCH",
        body: { contactPhone: cleaned },
      });
      setEditingPhone(false);
      load();
    } catch (err) {
      setPhoneError(err instanceof ApiError ? err.message : "Failed to update");
    } finally {
      setSavingPhone(false);
    }
  };

  const hasPrescription = !!order?.prescription;
  const prescriptionApproved =
    hasPrescription &&
    typeof order?.prescription === "object" &&
    order.prescription?.status === "APPROVED";
  const isPendingPayment =
    order?.status === "PLACED" && order?.paymentMethod !== "cod";
  const isUnpaid = order?.paymentStatus === "UNPAID";
  const canCustomerCancel =
    order && ["PLACED", "PAID", "PROCESSING"].includes(order.status);

  const paidEvent = order?.statusHistory
    ? [...order.statusHistory].reverse().find(
        (e) => e.status === "PAID" || e.status === "DELIVERED"
      )
    : undefined;
  const paidAt = paidEvent?.timestamp;
  const withinRefundWindow = paidAt
    ? (Date.now() - new Date(paidAt).getTime()) / (1000 * 60 * 60 * 24) <= 7
    : false;
  const canRequestRefund =
    order?.paymentStatus === "PAID" &&
    (!order.refundStatus || order.refundStatus === "NONE") &&
    withinRefundWindow;

  const paymentMethods: { key: PayMethod; label: string; enabled: boolean }[] =
    [
      { key: "esewa", label: "eSewa", enabled: settings.payments.esewa },
      { key: "khalti", label: "Khalti", enabled: settings.payments.khalti },
    ];
  const availableOnlineMethods = paymentMethods.filter((m) => m.enabled);

  const pay = async () => {
    if (!order) return;
    setPayError("");
    setPaying(true);
    try {
      if (method === "esewa") {
        const form = await api<{
          formUrl: string;
          fields: Record<string, string>;
        }>(`/payments/esewa/${order._id}/init`, { method: "POST" });
        const f = document.createElement("form");
        f.method = "POST";
        f.action = form.formUrl;
        for (const [k, v] of Object.entries(form.fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = k;
          input.value = v;
          f.appendChild(input);
        }
        document.body.appendChild(f);
        f.submit();
      } else if (method === "khalti") {
        const res = await api<{ paymentUrl: string }>(
          `/payments/khalti/${order._id}/init`,
          { method: "POST" }
        );
        window.location.href = res.paymentUrl;
      }
    } catch (err) {
      setPayError(err instanceof ApiError ? err.message : "Payment failed");
      setPaying(false);
    }
  };

  const cancelOrder = async () => {
    setCancelling(true);
    try {
      await api(`/orders/${orderId}/cancel`, {
        method: "POST",
        body: { reason: cancelReason },
      });
      setShowCancelForm(false);
      load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Cancellation failed");
    } finally {
      setCancelling(false);
    }
  };

  const requestRefund = async () => {
    setRefundError("");
    if (refundReason.trim().length < 10) {
      setRefundError("Please provide at least 10 characters.");
      return;
    }
    setRequestingRefund(true);
    try {
      await api(`/orders/${orderId}/refund`, {
        method: "POST",
        body: { reason: refundReason.trim() },
      });
      setShowRefundForm(false);
      setRefundReason("");
      load();
    } catch (err) {
      setRefundError(
        err instanceof ApiError ? err.message : "Refund request failed"
      );
    } finally {
      setRequestingRefund(false);
    }
  };

  const toggleRxId = (medId: string) =>
    setSelectedRxIds((prev) =>
      prev.includes(medId) ? prev.filter((x) => x !== medId) : [...prev, medId]
    );

  const uploadPrescription = async () => {
    setUploadErr("");
    if (!rxFile) {
      setUploadErr("Select a file first.");
      return;
    }
    if (selectedRxIds.length === 0) {
      setUploadErr("Tick at least one medicine.");
      return;
    }
    if (!ACCEPTED.split(",").includes(rxFile.type)) {
      setUploadErr("Invalid file type.");
      return;
    }
    if (rxFile.size > MAX_SIZE) {
      setUploadErr("File too large (max 5 MB).");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", rxFile);
      formData.append("medicineIds", selectedRxIds.join(","));
      await api("/prescriptions", { method: "POST", formData });
      setUploadMsg("Prescription submitted for review.");
      setRxFile(null);
      setSelectedRxIds([]);
    } catch (err) {
      setUploadErr(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const copyTrackingLink = () => {
    if (!order?.trackingNumber) return;
    navigator.clipboard.writeText(
      `${window.location.origin}/track/${order.trackingNumber}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">Order not found</h1>
        <Link
          href="/account/orders"
          className="mt-4 inline-block text-sm underline underline-offset-4"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-neutral-100" />
      </div>
    );
  }

  const phoneLocked = LOCKED_PHONE_STATUSES.includes(order.status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BackButton label="Back to orders" />

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Order #{order._id.slice(-8).toUpperCase()}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_CHIP[order.status] ?? "bg-neutral-100"}`}
          >
            {order.status}
          </span>
          {order.paymentStatus === "PAID" && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              Paid · {order.paymentMethod?.toUpperCase()}
            </span>
          )}
          {order.paymentStatus === "REFUNDED" && (
            <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700">
              Refunded
            </span>
          )}
          {order.refundStatus && order.refundStatus !== "NONE" && (
            <RefundBadge status={order.refundStatus} />
          )}
        </div>
      </div>

      <div className="mt-8 space-y-5">
        {/* Pipeline + tracking */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="mb-5 font-medium">Delivery status</h2>
          <OrderPipeline
            status={order.status}
            paymentMethod={order.paymentMethod}
            statusHistory={order.statusHistory}
          />
          {order.trackingNumber && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Tracking number
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tracking-wider text-neutral-900">
                    {order.trackingNumber}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`/track/${order.trackingNumber}`}
                    target="_blank"
                    rel="noopener"
                    className="rounded-md bg-emerald-500 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-400"
                  >
                    Track order →
                  </a>
                  <button
                    onClick={copyTrackingLink}
                    className="rounded-md border border-emerald-300 bg-white px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                  >
                    {copied ? "Copied ✓" : "Copy link"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Items */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="font-medium">Items ordered</h2>
          <ul className="mt-4 divide-y divide-neutral-100">
            {order.items.map((item, idx) => (
              <li key={idx} className="flex items-center gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-neutral-500">
                    Rs {item.unitPrice.toLocaleString()} × {item.quantity}
                  </p>
                </div>
                <p className="font-semibold">
                  Rs {(item.unitPrice * item.quantity).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-neutral-100 pt-4">
            <span className="text-sm text-neutral-500">Total</span>
            <span className="text-lg font-semibold">
              Rs {order.totalAmount.toLocaleString()}
            </span>
          </div>
        </section>

        {/* Payment */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="font-medium">Payment</h2>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-500">Method</span>
              <span className="font-medium capitalize">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Status</span>
              <span
                className={`font-medium ${
                  order.paymentStatus === "PAID"
                    ? "text-emerald-600"
                    : order.paymentStatus === "REFUNDED"
                      ? "text-purple-600"
                      : order.paymentStatus === "FAILED"
                        ? "text-red-600"
                        : "text-amber-600"
                }`}
              >
                {order.paymentStatus}
              </span>
            </div>
            {order.paymentRef && (
              <div className="flex justify-between">
                <span className="text-neutral-500">Reference</span>
                <span className="font-mono text-xs">{order.paymentRef}</span>
              </div>
            )}
            {order.refundStatus === "COMPLETED" && order.refundAmount && (
              <div className="flex justify-between border-t border-neutral-100 pt-2">
                <span className="text-neutral-500">Refunded</span>
                <span className="font-semibold text-purple-600">
                  Rs {order.refundAmount.toLocaleString()}
                </span>
              </div>
            )}
            {order.paymentMethod === "cod" &&
              order.status !== "DELIVERED" &&
              order.status !== "CANCELLED" && (
                <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  Cash on delivery — payment collected when your order is
                  delivered.
                </p>
              )}
          </div>
        </section>

        {/* Delivery address + editable contact phone */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="font-medium">Delivery details</h2>

          <div className="mt-2 space-y-2 text-sm text-neutral-600">
            <p className="flex items-start gap-2">
              <span className="text-neutral-400">📍</span>
              {order.deliveryAddress}
            </p>

            {!editingPhone ? (
              <div className="flex items-center gap-2">
                <span className="text-neutral-400">📞</span>
                <span>{order.contactPhone || "No number on file"}</span>
                {!phoneLocked && (
                  <button
                    onClick={startEditingPhone}
                    className="text-xs font-medium text-emerald-600 hover:underline"
                  >
                    Edit
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <span className="mt-2 text-neutral-400">📞</span>
                <div className="flex-1">
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="9812345678"
                      className={`w-40 rounded-md border px-3 py-1.5 text-sm outline-none focus:border-emerald-500 ${
                        phoneError ? "border-red-400" : "border-neutral-300"
                      }`}
                    />
                    <button
                      onClick={savePhone}
                      disabled={savingPhone}
                      className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {savingPhone ? "Saving…" : "Save"}
                    </button>
                    <button
                      onClick={() => { setEditingPhone(false); setPhoneError(""); }}
                      className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs text-neutral-600 hover:bg-neutral-50"
                    >
                      Cancel
                    </button>
                  </div>
                  {phoneError && <p className="mt-1 text-xs text-red-600">{phoneError}</p>}
                </div>
              </div>
            )}

            {phoneLocked && (
              <p className="text-xs text-neutral-400">
                Contact number can no longer be changed — order is already {order.status.toLowerCase()}.
              </p>
            )}
          </div>
        </section>

        {/* Prescription */}
        {rxItems.length > 0 && (
          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-medium">Prescription</h2>
            {hasPrescription ? (
              <div className="mt-3">
                {prescriptionApproved ? (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    ✓ Prescription approved
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-amber-600 border-t-transparent" />
                    Under pharmacist review
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                {uploadMsg ? (
                  <p className="text-sm text-indigo-800">✓ {uploadMsg}</p>
                ) : (
                  <>
                    <div className="space-y-2">
                      {rxItems.map((item, idx) => {
                        const medId =
                          typeof item.medicine === "object"
                            ? (item.medicine as { _id: string })._id
                            : "";
                        return (
                          <label
                            key={idx}
                            className="flex cursor-pointer items-center gap-3 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm"
                          >
                            <input
                              type="checkbox"
                              checked={selectedRxIds.includes(medId)}
                              onChange={() => medId && toggleRxId(medId)}
                              className="h-4 w-4 accent-emerald-500"
                            />
                            <span className="font-medium">{item.name}</span>
                          </label>
                        );
                      })}
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept={ACCEPTED}
                      className="hidden"
                      onChange={(e) => {
                        setRxFile(e.target.files?.[0] ?? null);
                        setUploadErr("");
                      }}
                    />
                    <div
                      onClick={() => fileRef.current?.click()}
                      className="mt-3 cursor-pointer rounded-lg border border-dashed border-indigo-300 bg-white px-3 py-2.5 text-sm text-indigo-700 hover:border-indigo-500"
                    >
                      {rxFile ? rxFile.name : "Click to choose file…"}
                    </div>
                    {uploadErr && (
                      <p className="mt-2 text-sm text-red-600">{uploadErr}</p>
                    )}
                    <Button
                      className="mt-3"
                      loading={uploading}
                      disabled={!rxFile || selectedRxIds.length === 0}
                      onClick={uploadPrescription}
                    >
                      Submit for review
                    </Button>
                  </>
                )}
              </div>
            )}
          </section>
        )}

        {/* Pay now */}
        {isPendingPayment && isUnpaid && availableOnlineMethods.length > 0 && (
          <section className="rounded-2xl border-2 border-emerald-500 bg-white p-5">
            <h2 className="font-medium">Complete payment</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Rs {order.totalAmount.toLocaleString()} due
            </p>
            <div className="mt-4 space-y-2">
              {availableOnlineMethods.map((m) => (
                <label
                  key={m.key}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm ${
                    method === m.key
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-neutral-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymethod"
                    checked={method === m.key}
                    onChange={() => setMethod(m.key)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span className="font-medium">{m.label}</span>
                </label>
              ))}
            </div>
            {payError && (
              <p className="mt-3 text-sm text-red-600">{payError}</p>
            )}
            <Button className="mt-4 w-full" loading={paying} onClick={pay}>
              Pay now - Rs {order.totalAmount.toLocaleString()}
            </Button>
          </section>
        )}

        {/* Delivered */}
        {order.status === "DELIVERED" &&
          (!order.refundStatus || order.refundStatus === "NONE") && (
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-sm font-medium text-emerald-800">
                ✓ Order delivered successfully
                {order.paymentMethod === "cod" && " · Cash collected"}
              </p>
            </section>
          )}

        {/* Cancelled */}
        {order.status === "CANCELLED" && (
          <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="text-sm font-medium text-red-800">Order cancelled</p>
            {order.cancelReason && (
              <p className="mt-1 text-sm text-red-600">
                Reason: {order.cancelReason}
              </p>
            )}
          </section>
        )}

        {/* Refund status display */}
        {order.refundStatus && order.refundStatus !== "NONE" && (
          <section className="rounded-2xl border border-purple-200 bg-purple-50 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-medium text-purple-900">Refund request</h2>
                <div className="mt-1">
                  <RefundBadge status={order.refundStatus} />
                </div>
              </div>
              <span className="text-2xl">💜</span>
            </div>
            <div className="mt-3 space-y-2 text-sm">
              {order.refundReason && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-purple-600">
                    Your reason
                  </p>
                  <p className="mt-1 text-neutral-700">{order.refundReason}</p>
                </div>
              )}
              {order.refundAmount && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-purple-600">
                    Refund amount
                  </p>
                  <p className="mt-1 text-lg font-bold text-purple-700">
                    Rs {order.refundAmount.toLocaleString()}
                  </p>
                </div>
              )}
              {order.refundNote && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-purple-600">
                    Note from admin
                  </p>
                  <p className="mt-1 text-neutral-700">{order.refundNote}</p>
                </div>
              )}
              {order.refundRequestedAt && (
                <p className="text-xs text-purple-500">
                  Requested {formatDateTime(order.refundRequestedAt)}
                </p>
              )}
              {order.refundedAt && (
                <p className="text-xs text-purple-500">
                  Completed {formatDateTime(order.refundedAt)}
                </p>
              )}
            </div>
            {order.refundStatus === "REQUESTED" && (
              <p className="mt-3 rounded-lg bg-purple-100 px-3 py-2 text-xs text-purple-700">
                Your request is under review. We'll process it within 3–5
                business days.
              </p>
            )}
            {order.refundStatus === "APPROVED" && (
              <p className="mt-3 rounded-lg bg-sky-100 px-3 py-2 text-xs text-sky-700">
                Refund approved! Rs{" "}
                {order.refundAmount?.toLocaleString()} will be returned to your
                original payment method.
              </p>
            )}
            {order.refundStatus === "COMPLETED" && (
              <p className="mt-3 rounded-lg bg-emerald-100 px-3 py-2 text-xs text-emerald-700">
                ✓ Refund of Rs {order.refundAmount?.toLocaleString()} has been
                processed.
              </p>
            )}
            {order.refundStatus === "REJECTED" && (
              <p className="mt-3 rounded-lg bg-red-100 px-3 py-2 text-xs text-red-700">
                Refund rejected. Reason: {order.refundNote}
              </p>
            )}
          </section>
        )}

        {/* Adaptive action: Cancel (+ auto refund if paid) OR Request refund */}
        {(() => {
          const isPaid = order.paymentStatus === "PAID";
          const notDelivered = ["PLACED", "PAID", "PROCESSING"].includes(order.status);
          const alreadyHasRefund = order.refundStatus && order.refundStatus !== "NONE";

          if (notDelivered && order.status !== "CANCELLED") {
            return (
              <section className="rounded-2xl border border-neutral-200 bg-white p-5">
                <h2 className="font-medium text-red-700">
                  {isPaid ? "Cancel & refund" : "Cancel order"}
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  {isPaid
                    ? `You paid Rs ${order.totalAmount.toLocaleString()} online. Cancelling will automatically start a refund.`
                    : "You can cancel this order before it ships. No payment was taken."}
                </p>
                {!showCancelForm ? (
                  <Button variant="danger" className="mt-3" onClick={() => setShowCancelForm(true)}>
                    {isPaid ? "Cancel & request refund" : "Cancel order"}
                  </Button>
                ) : (
                  <div className="mt-3">
                    <textarea
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      rows={2}
                      placeholder="Reason for cancellation (optional)"
                      className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                    <div className="mt-3 flex gap-2">
                      <Button variant="danger" loading={cancelling} onClick={cancelOrder}>
                        {isPaid ? "Cancel & refund" : "Confirm cancellation"}
                      </Button>
                      <Button variant="ghost" onClick={() => setShowCancelForm(false)}>
                        Keep order
                      </Button>
                    </div>
                  </div>
                )}
              </section>
            );
          }

          if (order.status === "DELIVERED" && isPaid && !alreadyHasRefund && canRequestRefund) {
            return (
              <section className="rounded-2xl border border-neutral-200 bg-white p-5">
                <h2 className="font-medium">Request a refund</h2>
                <p className="mt-1 text-sm text-neutral-500">
                  You paid Rs {order.totalAmount.toLocaleString()}. You can request a refund within 7 days of delivery.
                </p>
                {!showRefundForm ? (
                  <Button variant="outline" className="mt-3" onClick={() => setShowRefundForm(true)}>
                    Request refund
                  </Button>
                ) : (
                  <div className="mt-3">
                    <textarea
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      rows={3}
                      placeholder="Describe the issue - wrong item, damaged, etc."
                      className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                    <p className="mt-1 text-xs text-neutral-400">
                      {refundReason.length}/1000 · minimum 10 characters
                    </p>
                    {refundError && (
                      <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                        {refundError}
                      </p>
                    )}
                    <div className="mt-3 flex gap-2">
                      <Button loading={requestingRefund} onClick={requestRefund}>
                        Submit refund request
                      </Button>
                      <Button variant="ghost" onClick={() => { setShowRefundForm(false); setRefundReason(""); setRefundError(""); }}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </section>
            );
          }

          return null;
        })()}
      </div>
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <RequireAuth roles={["customer"]}>
      <Suspense>
        <OrderDetail />
      </Suspense>
    </RequireAuth>
  );
}