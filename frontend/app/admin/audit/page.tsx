"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { AuditLog, Paginated } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

const ACTION_COLORS: Record<string, string> = {
  REGISTER: "bg-emerald-50 text-emerald-700",
  LOGIN_SUCCESS: "bg-emerald-50 text-emerald-700",
  MFA_SUCCESS: "bg-emerald-50 text-emerald-700",
  PRESCRIPTION_APPROVED: "bg-emerald-50 text-emerald-700",
  LOGIN_FAIL: "bg-red-50 text-red-700",
  ACCOUNT_LOCKED: "bg-red-50 text-red-700",
  TOKEN_REUSE_DETECTED: "bg-red-50 text-red-700",
  MFA_FAIL: "bg-red-50 text-red-700",
  PRESCRIPTION_REJECTED: "bg-red-50 text-red-700",
  MFA_ENABLED: "bg-indigo-50 text-indigo-700",
  MFA_DISABLED: "bg-indigo-50 text-indigo-700",
  ROLE_CHANGED: "bg-amber-50 text-amber-700",
  LOCKED_LOGIN_ATTEMPT: "bg-amber-50 text-amber-700",
  DOCUMENT_VIEWED: "bg-sky-50 text-sky-700",
  PRESCRIPTION_UPLOADED: "bg-sky-50 text-sky-700",
  TOKEN_REFRESH: "bg-neutral-100 text-neutral-600",
  LOGOUT: "bg-neutral-100 text-neutral-600",
};

const ACTION_FILTERS = [
  "", "LOGIN_SUCCESS", "LOGIN_FAIL", "ACCOUNT_LOCKED",
  "TOKEN_REUSE_DETECTED", "MFA_ENABLED", "MFA_FAIL",
  "PRESCRIPTION_UPLOADED", "PRESCRIPTION_APPROVED",
  "PRESCRIPTION_REJECTED", "DOCUMENT_VIEWED", "ROLE_CHANGED",
];

export default function AuditLogPage() {
  const [data, setData] = useState<Paginated<AuditLog> | null>(null);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");

  useEffect(() => {
    const q = new URLSearchParams({ page: String(page), limit: "25" });
    if (action) q.set("action", action);
    api<Paginated<AuditLog>>(`/audit?${q.toString()}`)
      .then(setData)
      .catch(() => {});
  }, [page, action]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-medium">Audit log</h2>
          <p className="text-sm text-neutral-500">
            {data ? `${data.total} events` : "Loading…"}
          </p>
        </div>
        <select
          value={action}
          onChange={(e) => { setAction(e.target.value); setPage(1); }}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        >
          <option value="">All actions</option>
          {ACTION_FILTERS.filter(Boolean).map((a) => (
            <option key={a} value={a}>{a.replace(/_/g, " ")}</option>
          ))}
        </select>
      </div>

      {data === null ? (
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-neutral-100" />
      ) : data.items.length === 0 ? (
        <p className="py-24 text-center text-neutral-500">No audit events found.</p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-400">
              <tr>
                <th className="px-4 py-3 text-left">Action</th>
                <th className="px-4 py-3 text-left">User</th>
                <th className="px-4 py-3 text-left">Detail</th>
                <th className="px-4 py-3 text-left">IP</th>
                <th className="px-4 py-3 text-left">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data.items.map((log) => (
                <tr key={log._id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ACTION_COLORS[log.action] ?? "bg-neutral-100 text-neutral-600"}`}>
                      {log.action.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{log.user?.name ?? "-"}</p>
                    <p className="text-xs text-neutral-400">{log.email ?? log.user?.email}</p>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <p className="truncate text-neutral-600">{log.detail ?? "-"}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-neutral-500">
                    {log.ip ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-xs text-neutral-500">
                    {formatDateTime(log.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm disabled:opacity-40 hover:border-emerald-500"
          >
            Previous
          </button>
          <span className="px-3 text-sm text-neutral-500">Page {page} of {data.pages}</span>
          <button
            disabled={page >= data.pages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm disabled:opacity-40 hover:border-emerald-500"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}