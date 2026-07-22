"use client";

import Link from "next/link";
import BackButton from "@/components/BackButton";
import { useCallback, useEffect, useRef, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { api, ApiError } from "@/lib/api";
import { Prescription } from "@/lib/types";
import StatusBadge from "@/components/StatusBadge";
import Button from "@/components/ui/Button";
import { formatDateTime, formatBytes, API_ORIGIN } from "@/lib/format";

const ACCEPTED = "image/jpeg,image/png,image/webp,application/pdf";
const MAX_SIZE = 5 * 1024 * 1024;

function PrescriptionCenter() {
  const [prescriptions, setPrescriptions] = useState<Prescription[] | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    api<{ prescriptions: Prescription[] }>("/prescriptions/mine")
      .then((d) => setPrescriptions(d.prescriptions))
      .catch(() => setPrescriptions([]));
  }, []);

  useEffect(load, [load]);

  const upload = async (file: File) => {
    setError("");
    setNotice("");

    if (!ACCEPTED.split(",").includes(file.type)) {
      setError("Only JPEG, PNG, WEBP or PDF files are accepted.");
      return;
    }
    if (file.size > MAX_SIZE) {
      setError("File is larger than 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await api("/prescriptions", { method: "POST", formData });
      setNotice("Uploaded. A pharmacist will review it shortly.");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const viewDocument = async (id: string) => {
    setError("");
    try {
      const data = await api<{ url: string }>(`/prescriptions/${id}/link`);
      window.open(`${API_ORIGIN}${data.url}`, "_blank", "noopener");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not open document");
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <BackButton />
      <h1 className="text-2xl font-semibold tracking-tight">Prescriptions</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Upload a photo or PDF of your prescription. A licensed pharmacist
        reviews every document before prescription orders can be placed.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) upload(file);
        }}
        onClick={() => inputRef.current?.click()}
        className={`mt-8 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed py-12 transition-colors ${
          dragging
            ? "border-neutral-900 bg-neutral-50"
            : "border-neutral-300 hover:border-neutral-500"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
          }}
        />
        {uploading ? (
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-900 border-t-transparent" />
        ) : (
          <>
            <p className="text-sm font-medium">
              Drop your prescription here, or click to browse
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              JPEG, PNG, WEBP or PDF · up to 5 MB · stored encrypted
            </p>
          </>
        )}
      </div>

      {notice && (
        <p className="mt-4 rounded-md bg-neutral-100 px-3 py-2 text-sm text-neutral-800">
          {notice}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="mt-10">
        <h2 className="font-medium">Your documents</h2>
        {prescriptions === null ? (
          <div className="mt-4 h-32 animate-pulse rounded-xl bg-neutral-100" />
        ) : prescriptions.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">Nothing uploaded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-neutral-100 rounded-xl border border-neutral-200">
            {prescriptions.map((p) => (
              <li key={p.id} className="px-5 py-4">
                {/* ── Header row ── */}
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {p.originalName}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {formatDateTime(p.createdAt)} · {formatBytes(p.sizeBytes)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={p.status} />
                    <Button
                      variant="ghost"
                      className="h-8 px-2 text-xs"
                      onClick={() => viewDocument(p.id)}
                    >
                      View
                    </Button>
                  </div>
                </div>

                {/* ── Rejected ── */}
                {p.status === "REJECTED" && p.rejectionReason && (
                  <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    Reason: {p.rejectionReason} - you can upload a corrected
                    document above.
                  </p>
                )}

                {/* ── Approved ── */}
                {p.status === "APPROVED" && (
                  <div className="mt-3 space-y-2">
                    {p.authorizedMedicines && p.authorizedMedicines.length > 0 && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                        <p className="text-sm font-medium text-emerald-800">
                          ✓ Approved - ready to purchase
                        </p>
                        <p className="mt-1 text-xs text-emerald-700">
                          {p.authorizedMedicines
                            .map((m) => m.name ?? m.id)
                            .join(", ")}
                        </p>
                        {!p.consumed ? (
                          <Link
                            href="/cart"
                            className="mt-2 inline-block rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                          >
                            Go to cart to purchase →
                          </Link>
                        ) : (
                          <p className="mt-2 text-xs text-neutral-500">
                            Used in an order.
                          </p>
                        )}
                      </div>
                    )}
                    <p className="text-xs text-neutral-500">
                      Reviewed{p.reviewedBy ? ` by ${p.reviewedBy}` : ""}
                      {p.reviewedAt
                        ? ` on ${formatDateTime(p.reviewedAt)}`
                        : ""}{" "}
                      - usable at checkout.
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function PrescriptionsPage() {
  return (
    <RequireAuth roles={["customer"]}>
      <PrescriptionCenter />
    </RequireAuth>
  );
}