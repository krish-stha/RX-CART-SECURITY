"use client";

import { useCallback, useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import { Prescription, Paginated, PrescriptionStatus } from "@/lib/types";
import StatusBadge from "@/components/StatusBadge";
import Button from "@/components/ui/Button";
import { formatDateTime, formatBytes, API_ORIGIN } from "@/lib/format";

const TABS: { value: PrescriptionStatus; label: string; icon: string }[] = [
  { value: "PENDING", label: "Pending review", icon: "⏳" },
  { value: "APPROVED", label: "Approved", icon: "✅" },
  { value: "REJECTED", label: "Rejected", icon: "❌" },
];

function ReviewQueue() {
  const { user } = useAuth();
  const [tab, setTab] = useState<PrescriptionStatus>("PENDING");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Prescription> | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [acting, setActing] = useState<string | null>(null);
  const [approving, setApproving] = useState<string | null>(null);
  const [selectedMeds, setSelectedMeds] = useState<string[]>([]);
  const [rxMedicines, setRxMedicines] = useState<{ _id: string; name: string }[]>([]);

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
    api<Paginated<Prescription>>("/prescriptions/queue?status=PENDING&page=1&limit=1")
      .then((d) => setPendingCount(d.total))
      .catch(() => {});
  }, [tab]);

  useEffect(() => {
    api<{ items: { _id: string; name: string }[] }>("/medicines?rx=true&limit=50")
      .then((d) => setRxMedicines(d.items))
      .catch(() => {});
  }, []);

  const openDocument = async (id: string) => {
    setError("");
    try {
      const link = await api<{ url: string }>(`/prescriptions/${id}/link`);
      window.open(`${API_ORIGIN}${link.url}`, "_blank", "noopener");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not open document");
    }
  };

  const review = async (id: string, action: "approve" | "reject", medicineIds?: string[]) => {
    setError("");
    setActing(id);
    try {
      const body: { action: string; reason?: string; authorizedMedicineIds?: string[] } = { action };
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
    <div className="mx-auto max-w-4xl px-4 py-10">

      {/* Header */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500 text-3xl font-bold text-white">
            {user?.name.charAt(0).toUpperCase() ?? "P"}
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-neutral-900">{user?.name}</h1>
            <p className="text-sm text-neutral-500">{user?.email}</p>
            <span className="mt-1 inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              Licensed Pharmacist
            </span>
          </div>
          {pendingCount > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-center">
              <p className="text-2xl font-bold text-amber-700">{pendingCount}</p>
              <p className="text-xs text-amber-600">awaiting review</p>
            </div>
          )}
        </div>
      </div>

      {/* Audit notice */}
      <div className="mt-4 flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3">
        <span className="text-lg">🔒</span>
        <p className="text-sm text-indigo-800">
          Every document you open is recorded in the security audit log with your identity and timestamp.
        </p>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => { setTab(t.value); setPage(1); }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors ${
              tab === t.value
                ? "bg-white text-neutral-900 shadow-sm"
                : "text-neutral-500 hover:text-neutral-700"
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
            {t.value === "PENDING" && pendingCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-xs font-bold text-white">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {data === null ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-neutral-100" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-4xl">{tab === "PENDING" ? "✅" : tab === "APPROVED" ? "💊" : "📋"}</p>
          <p className="mt-4 font-medium text-neutral-700">
            {tab === "PENDING" ? "Queue is clear — nothing waiting for review" : `No ${tab.toLowerCase()} prescriptions`}
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {data.items.map((p) => (
            <li key={p.id} className={`overflow-hidden rounded-2xl border bg-white transition-shadow hover:shadow-md ${
              p.status === "PENDING" ? "border-amber-200" : p.status === "APPROVED" ? "border-emerald-200" : "border-red-200"
            }`}>
              <div className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-lg">
                        {p.mimeType === "application/pdf" ? "📄" : "🖼️"}
                      </span>
                      <div>
                        <p className="font-semibold text-neutral-900">{p.originalName}</p>
                        <p className="text-xs text-neutral-400">{formatBytes(p.sizeBytes)} · {p.mimeType}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white">
                        {(p.customer?.name ?? "?").charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{p.customer?.name}</p>
                        <p className="text-xs text-neutral-400">{p.customer?.email}</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-neutral-400">Uploaded {formatDateTime(p.createdAt)}</p>
                    {p.status === "REJECTED" && p.rejectionReason && (
                      <div className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                        Rejection reason: {p.rejectionReason}
                      </div>
                    )}
                    {p.status === "APPROVED" && p.authorizedMedicines && p.authorizedMedicines.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {p.authorizedMedicines.map((m) => (
                          <span key={m.id} className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            {m.name ?? m.id}
                          </span>
                        ))}
                        {p.consumed && (
                          <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs text-neutral-500">used</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <StatusBadge status={p.status} />
                    <div className="flex gap-2">
                      <Button variant="outline" className="h-9" onClick={() => openDocument(p.id)}>
                        View document
                      </Button>
                      {p.status === "PENDING" && rejecting !== p.id && approving !== p.id && (
                        <>
                          <Button className="h-9" onClick={() => {
                            setApproving(p.id);
                            setSelectedMeds((p.authorizedMedicines ?? []).map((m) => m.id));
                            setRejecting(null);
                          }}>
                            Approve
                          </Button>
                          <Button variant="danger" className="h-9" onClick={() => {
                            setRejecting(p.id);
                            setApproving(null);
                            setReason("");
                          }}>
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {approving === p.id && (
                <div className="border-t border-neutral-100 bg-emerald-50 px-5 py-4">
                  <p className="text-sm font-semibold text-emerald-900">Select which medicines this prescription authorises</p>
                  <p className="mt-0.5 text-xs text-emerald-700">The customer can only purchase the medicines you select here.</p>
                  <div className="mt-3 grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {rxMedicines.map((m) => (
                      <label key={m._id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm hover:border-emerald-400">
                        <input
                          type="checkbox"
                          checked={selectedMeds.includes(m._id)}
                          onChange={(e) => setSelectedMeds((prev) =>
                            e.target.checked ? [...prev, m._id] : prev.filter((x) => x !== m._id)
                          )}
                          className="h-4 w-4 accent-emerald-600"
                        />
                        {m.name}
                      </label>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button disabled={selectedMeds.length === 0} loading={acting === p.id} onClick={() => review(p.id, "approve", selectedMeds)}>
                      Confirm approval ({selectedMeds.length} medicine{selectedMeds.length !== 1 ? "s" : ""})
                    </Button>
                    <Button variant="ghost" onClick={() => { setApproving(null); setSelectedMeds([]); }}>Cancel</Button>
                  </div>
                </div>
              )}

              {rejecting === p.id && (
                <div className="border-t border-neutral-100 bg-red-50 px-5 py-4">
                  <p className="text-sm font-semibold text-red-900">Reason for rejection</p>
                  <p className="mt-0.5 text-xs text-red-700">This message is shown to the customer so they can correct their upload.</p>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    placeholder="e.g. Document is unreadable — please upload a clearer photo."
                    className="mt-3 w-full rounded-xl border border-red-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-400"
                  />
                  <div className="mt-3 flex gap-2">
                    <Button variant="danger" disabled={reason.trim().length < 3} loading={acting === p.id} onClick={() => review(p.id, "reject")}>
                      Confirm rejection
                    </Button>
                    <Button variant="ghost" onClick={() => { setRejecting(null); setReason(""); }}>Cancel</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {data && data.pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="px-3 text-sm text-neutral-500">Page {page} of {data.pages}</span>
          <Button variant="outline" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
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