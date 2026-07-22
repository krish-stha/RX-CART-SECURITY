"use client";

import { useCallback, useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { api, ApiError } from "@/lib/api";
import { Prescription, Paginated, PrescriptionStatus } from "@/lib/types";
import StatusBadge from "@/components/StatusBadge";
import Button from "@/components/ui/Button";
import { formatDateTime, formatBytes, API_ORIGIN } from "@/lib/format";
import BackButton from "@/components/BackButton";

const TABS: { value: PrescriptionStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

function ReviewQueue() {
  const [tab, setTab] = useState<PrescriptionStatus>("PENDING");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Prescription> | null>(null);
  const [error, setError] = useState("");

  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [acting, setActing] = useState<string | null>(null);

  const [approving, setApproving] = useState<string | null>(null);
  const [selectedMeds, setSelectedMeds] = useState<string[]>([]);
  const [rxMedicines, setRxMedicines] = useState<
    { _id: string; name: string }[]
  >([]);

  const load = useCallback(() => {
    setError("");
    api<Paginated<Prescription>>(
      `/prescriptions/queue?status=${tab}&page=${page}&limit=20`
    )
      .then(setData)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Failed to load queue")
      );
  }, [tab, page]);

  useEffect(load, [load]);

  useEffect(() => {
    api<{ items: { _id: string; name: string }[] }>(
      "/medicines?rx=true&limit=50"
    )
      .then((d) => setRxMedicines(d.items))
      .catch(() => {});
  }, []);

  const openDocument = async (id: string) => {
    setError("");
    try {
      const link = await api<{ url: string }>(`/prescriptions/${id}/link`);
      window.open(`${API_ORIGIN}${link.url}`, "_blank", "noopener");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not open document"
      );
    }
  };

  const review = async (
    id: string,
    action: "approve" | "reject",
    medicineIds?: string[]
  ) => {
    setError("");
    setActing(id);
    try {
      const body: {
        action: string;
        reason?: string;
        authorizedMedicineIds?: string[];
      } = { action };
      if (action === "reject") body.reason = reason.trim();
      if (action === "approve") body.authorizedMedicineIds = medicineIds ?? [];
      await api(`/prescriptions/${id}/review`, { method: "POST", body });
      setRejecting(null);
      setApproving(null);
      setSelectedMeds([]);
      setReason("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Review failed");
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <BackButton />
      <h1 className="text-2xl font-semibold tracking-tight">
        Prescription review
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        Every document view is recorded in the audit log.
      </p>

      <div className="mt-8 flex gap-1 border-b border-neutral-200">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => {
              setTab(t.value);
              setPage(1);
            }}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === t.value
                ? "border-emerald-500 text-emerald-600"
                : "border-transparent text-neutral-500 hover:text-neutral-900"
            }`}
          >
            {t.label}
            {t.value === "PENDING" && tab === "PENDING" && data
              ? ` (${data.total})`
              : ""}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {data === null ? (
        <div className="mt-6 h-48 animate-pulse rounded-xl bg-neutral-100" />
      ) : data.items.length === 0 ? (
        <p className="py-24 text-center text-neutral-500">
          {tab === "PENDING"
            ? "Queue is clear. Nothing waiting for review."
            : `No ${tab.toLowerCase()} prescriptions.`}
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {data.items.map((p) => (
            <li key={p.id} className="rounded-xl border border-neutral-200 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{p.originalName}</p>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="mt-1 text-sm text-neutral-500">
                    {p.customer?.name} · {p.customer?.email}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    Uploaded {formatDateTime(p.createdAt)} ·{" "}
                    {formatBytes(p.sizeBytes)} · {p.mimeType}
                  </p>
                  {p.status === "REJECTED" && p.rejectionReason && (
                    <p className="mt-2 text-sm text-red-700">
                      Reason: {p.rejectionReason}
                    </p>
                  )}
                  {p.status === "APPROVED" &&
                    p.authorizedMedicines &&
                    p.authorizedMedicines.length > 0 && (
                      <p className="mt-2 text-xs text-neutral-500">
                        Authorizes:{" "}
                        {p.authorizedMedicines
                          .map((m) => m.name ?? m.id)
                          .join(", ")}
                        {p.consumed ? " · used" : ""}
                      </p>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="outline"
                    className="h-9"
                    onClick={() => openDocument(p.id)}
                  >
                    View document
                  </Button>
                  {p.status === "PENDING" &&
                    rejecting !== p.id &&
                    approving !== p.id && (
                      <>
                        <Button
                          className="h-9"
                          onClick={() => {
                            setApproving(p.id);
                            // Pre-tick the medicines the customer selected
                            setSelectedMeds(
                              (p.authorizedMedicines ?? []).map((m) => m.id)
                            );
                            setRejecting(null);
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          className="h-9"
                          onClick={() => {
                            setRejecting(p.id);
                            setApproving(null);
                            setReason("");
                          }}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                </div>
              </div>

              {approving === p.id && (
                <div className="mt-4 border-t border-neutral-100 pt-4">
                  <label className="block text-sm font-medium">
                    Medicines this prescription authorizes
                  </label>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    The customer will only be able to purchase the medicines you
                    select here.
                  </p>
                  <div className="mt-3 grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {rxMedicines.map((m) => (
                      <label
                        key={m._id}
                        className="flex items-center gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMeds.includes(m._id)}
                          onChange={(e) =>
                            setSelectedMeds((prev) =>
                              e.target.checked
                                ? [...prev, m._id]
                                : prev.filter((x) => x !== m._id)
                            )
                          }
                          className="h-4 w-4 accent-neutral-900"
                        />
                        {m.name}
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button
                      disabled={selectedMeds.length === 0}
                      loading={acting === p.id}
                      onClick={() => review(p.id, "approve", selectedMeds)}
                    >
                      Confirm approval
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setApproving(null);
                        setSelectedMeds([]);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {rejecting === p.id && (
                <div className="mt-4 border-t border-neutral-100 pt-4">
                  <label className="block text-sm font-medium">
                    Reason for rejection
                  </label>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Shown to the customer so they can upload a corrected
                    document.
                  </p>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    placeholder="e.g. Document is unreadable , please upload a clearer photo."
                    className="mt-2 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-900"
                  />
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="danger"
                      disabled={reason.trim().length < 3}
                      loading={acting === p.id}
                      onClick={() => review(p.id, "reject")}
                    >
                      Confirm rejection
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setRejecting(null);
                        setReason("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {data && data.pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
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

export default function PharmacistPage() {
  return (
    <RequireAuth roles={["pharmacist"]}>
      <ReviewQueue />
    </RequireAuth>
  );
}