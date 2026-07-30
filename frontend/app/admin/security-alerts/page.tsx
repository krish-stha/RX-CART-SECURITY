"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

type Severity =
  | "low"
  | "medium"
  | "high"
  | "critical";

type Status =
  | "unread"
  | "read"
  | "dismissed";

interface AlertUser {
  _id: string;
  name: string;
  email: string;
}

interface SecurityAlert {
  _id: string;
  type: string;
  severity: Severity;
  status: Status;
  title: string;
  message: string;
  sourceAction: string;
  user?: AlertUser;
  email?: string;
  ip?: string;
  occurrenceCount: number;
  firstOccurredAt: string;
  lastOccurredAt: string;
}

interface AlertResponse {
  items: SecurityAlert[];
  total: number;
  page: number;
  limit: number;
  pages: number;
  summary: {
    unread: number;
    critical: number;
    high: number;
  };
}

const SEVERITY_CLASS:
  Record<Severity, string> = {
    low: "bg-sky-50 text-sky-700",
    medium:
      "bg-amber-50 text-amber-700",
    high: "bg-orange-50 text-orange-700",
    critical: "bg-red-50 text-red-700",
  };

export default function SecurityAlertsPage() {
  const [data, setData] =
    useState<AlertResponse | null>(null);
  const [page, setPage] = useState(1);
  const [severity, setSeverity] =
    useState("");
  const [status, setStatus] =
    useState("");
  const [search, setSearch] =
    useState("");
  const [busyId, setBusyId] =
    useState<string | null>(null);
  const [error, setError] =
    useState("");

  const load = useCallback(async () => {
    const query = new URLSearchParams({
      page: String(page),
      limit: "25",
    });

    if (severity) {
      query.set("severity", severity);
    }

    if (status) {
      query.set("status", status);
    }

    if (search.trim()) {
      query.set("search", search.trim());
    }

    try {
      setError("");
      const result =
        await api<AlertResponse>(
          `/admin/security-alerts?${query.toString()}`
        );
      setData(result);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load security alerts."
      );
    }
  }, [page, search, severity, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateAlert = async (
    id: string,
    action: "read" | "dismiss"
  ) => {
    try {
      setBusyId(id);
      setError("");
      await api(
        `/admin/security-alerts/${id}/${action}`,
        {
          method: "PATCH",
        }
      );
      await load();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update the alert."
      );
    } finally {
      setBusyId(null);
    }
  };

  const cards = [
    {
      label: "Unread",
      value: data?.summary.unread ?? 0,
    },
    {
      label: "Critical",
      value: data?.summary.critical ?? 0,
    },
    {
      label: "High",
      value: data?.summary.high ?? 0,
    },
    {
      label: "Filtered results",
      value: data?.total ?? 0,
    },
  ];

  return (
    <div>
      <div>
        <h2 className="font-medium">
          Security alerts
        </h2>
        <p className="mt-1 text-sm text-neutral-500">
          Review important authentication,
          access-control, and account-security
          events.
        </p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-neutral-200 bg-white p-4"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
              {card.label}
            </p>
            <p className="mt-2 text-2xl font-semibold">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search title, email, IP, or action"
          className="min-w-64 flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        />

        <select
          value={severity}
          onChange={(event) => {
            setSeverity(event.target.value);
            setPage(1);
          }}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        >
          <option value="">
            All severities
          </option>
          <option value="critical">
            Critical
          </option>
          <option value="high">High</option>
          <option value="medium">
            Medium
          </option>
          <option value="low">Low</option>
        </select>

        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        >
          <option value="">
            Active alerts
          </option>
          <option value="unread">
            Unread
          </option>
          <option value="read">Read</option>
          <option value="dismissed">
            Dismissed
          </option>
        </select>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {data === null ? (
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-neutral-100" />
      ) : data.items.length === 0 ? (
        <p className="py-24 text-center text-neutral-500">
          No security alerts found.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {data.items.map((alert) => (
            <article
              key={alert._id}
              className={`rounded-2xl border p-5 ${
                alert.status === "unread"
                  ? "border-emerald-200 bg-emerald-50/20"
                  : "border-neutral-200 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${SEVERITY_CLASS[alert.severity]}`}
                    >
                      {alert.severity}
                    </span>
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs text-neutral-600">
                      {alert.sourceAction.replace(
                        /_/g,
                        " "
                      )}
                    </span>
                    {alert.occurrenceCount > 1 && (
                      <span className="text-xs text-neutral-500">
                        {alert.occurrenceCount} occurrences
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 font-semibold">
                    {alert.title}
                  </h3>
                  <p className="mt-1 text-sm text-neutral-600">
                    {alert.message}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-500">
                    <span>
                      User:{" "}
                      {alert.user?.name ??
                        alert.email ??
                        "-"}
                    </span>
                    <span>
                      IP: {alert.ip ?? "-"}
                    </span>
                    <span>
                      Last event:{" "}
                      {formatDateTime(
                        alert.lastOccurredAt
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  {alert.status !== "read" &&
                    alert.status !==
                      "dismissed" && (
                      <button
                        type="button"
                        disabled={
                          busyId === alert._id
                        }
                        onClick={() =>
                          void updateAlert(
                            alert._id,
                            "read"
                          )
                        }
                        className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:border-emerald-500 disabled:opacity-50"
                      >
                        Mark read
                      </button>
                    )}

                  {alert.status !==
                    "dismissed" && (
                    <button
                      type="button"
                      disabled={
                        busyId === alert._id
                      }
                      onClick={() =>
                        void updateAlert(
                          alert._id,
                          "dismiss"
                        )
                      }
                      className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm text-neutral-600 hover:border-red-400 hover:text-red-600 disabled:opacity-50"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() =>
              setPage((value) => value - 1)
            }
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-3 text-sm text-neutral-500">
            Page {page} of {data.pages}
          </span>
          <button
            type="button"
            disabled={page >= data.pages}
            onClick={() =>
              setPage((value) => value + 1)
            }
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}