"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

interface ContactMessage {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "unread" | "read" | "replied";
  adminNote?: string;
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
}

interface Paginated {
  items: ContactMessage[];
  total: number;
  page: number;
  pages: number;
  unreadCount: number;
}

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
  { value: "replied", label: "Replied" },
];

const STATUS_CHIP: Record<string, string> = {
  unread: "bg-red-100 text-red-700",
  read: "bg-sky-100 text-sky-700",
  replied: "bg-emerald-100 text-emerald-700",
};

export default function AdminMessages() {
  const [data, setData] = useState<Paginated | null>(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [acting, setActing] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const q = new URLSearchParams({ page: String(page), limit: "20" });
    if (filter) q.set("status", filter);
    api<Paginated>(`/contact?${q.toString()}`)
      .then(setData)
      .catch(() => {});
  }, [page, filter]);

  useEffect(load, [load]);

  // Auto-mark as read when expanded
  const expand = async (msg: ContactMessage) => {
    if (expanded === msg._id) {
      setExpanded(null);
      return;
    }
    setExpanded(msg._id);
    if (msg.status === "unread") {
      try {
        await api(`/contact/${msg._id}`, {
          method: "PATCH",
          body: { status: "read" },
        });
        load();
      } catch {}
    }
  };

  const sendReply = async (id: string) => {
    setError("");
    const reply = replyInputs[id]?.trim();
    if (!reply || reply.length < 5) {
      setError("Reply must be at least 5 characters.");
      return;
    }
    setActing(id);
    try {
      await api(`/contact/${id}/reply`, {
        method: "POST",
        body: { reply },
      });
      setReplyInputs((p) => ({ ...p, [id]: "" }));
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to send reply");
    } finally {
      setActing(null);
    }
  };

  const saveNote = async (id: string) => {
    setActing(id);
    try {
      await api(`/contact/${id}`, {
        method: "PATCH",
        body: { adminNote: noteInputs[id] },
      });
      load();
    } catch {}
    finally { setActing(null); }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this message?")) return;
    setActing(id);
    try {
      await api(`/contact/${id}`, { method: "DELETE" });
      setExpanded(null);
      load();
    } catch {}
    finally { setActing(null); }
  };

  return (
    <div>
      {/* Filter tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => { setFilter(f.value); setPage(1); }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                filter === f.value
                  ? "bg-emerald-500 text-white"
                  : "border border-neutral-300 text-neutral-600 hover:border-emerald-500"
              }`}
            >
              {f.label}
              {f.value === "unread" && data?.unreadCount ? (
                <span className="ml-1.5 rounded-full bg-red-500 px-1.5 py-0.5 text-xs text-white">
                  {data.unreadCount}
                </span>
              ) : null}
            </button>
          ))}
        </div>
        {data && (
          <p className="text-sm text-neutral-500">
            {data.total} message{data.total !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      {error && (
        <p className="my-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {data === null ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-neutral-100" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-3xl">💬</p>
          <p className="mt-4 text-neutral-500">No messages.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {data.items.map((msg) => {
            const isOpen = expanded === msg._id;
            return (
              <li
                key={msg._id}
                className={`overflow-hidden rounded-2xl border bg-white transition-shadow hover:shadow-md ${
                  msg.status === "unread"
                    ? "border-emerald-300"
                    : "border-neutral-200"
                }`}
              >
                {/* Collapsed row */}
                <button
                  onClick={() => expand(msg)}
                  className="flex w-full items-center gap-4 px-5 py-4 text-left"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      msg.status === "unread" ? "bg-red-500" : "bg-transparent"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{msg.name}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CHIP[msg.status]}`}
                      >
                        {msg.status}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-neutral-600">
                      {msg.subject}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {msg.email} · {formatDateTime(msg.createdAt)}
                    </p>
                  </div>
                  <svg
                    className={`h-4 w-4 shrink-0 text-neutral-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>

                {/* Expanded */}
                {isOpen && (
                  <div className="space-y-5 border-t border-neutral-100 px-5 pb-6 pt-5">

                    {/* Customer message */}
                    <div className="rounded-xl bg-neutral-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                        Message from {msg.name}
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-neutral-700">
                        {msg.message}
                      </p>
                    </div>

                    {/* Existing reply */}
                    {msg.adminReply && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                          Your reply
                          {msg.repliedAt && (
                            <span className="ml-2 font-normal text-emerald-500">
                              · sent {formatDateTime(msg.repliedAt)}
                            </span>
                          )}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-neutral-800">
                          {msg.adminReply}
                        </p>
                      </div>
                    )}

                    {/* Reply box */}
                    <div className="rounded-xl border border-neutral-200 p-4">
                      <p className="text-sm font-medium text-neutral-900">
                        {msg.adminReply ? "Update reply" : "Send a reply"}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        The customer will see this when they check their messages on the contact page.
                      </p>
                      <textarea
                        rows={3}
                        value={replyInputs[msg._id] ?? msg.adminReply ?? ""}
                        onChange={(e) =>
                          setReplyInputs((p) => ({
                            ...p,
                            [msg._id]: e.target.value,
                          }))
                        }
                        placeholder="Type your reply here…"
                        className="mt-3 w-full resize-none rounded-xl border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                      />
                      <button
                        disabled={
                          acting === msg._id ||
                          !replyInputs[msg._id]?.trim() ||
                          replyInputs[msg._id]?.trim() === msg.adminReply
                        }
                        onClick={() => sendReply(msg._id)}
                        className="mt-3 rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-40"
                      >
                        {acting === msg._id
                          ? "Sending…"
                          : msg.adminReply
                            ? "Update reply"
                            : "Send reply"}
                      </button>
                    </div>

                    {/* Internal note */}
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                        Internal note (not visible to customer)
                      </label>
                      <textarea
                        rows={2}
                        value={noteInputs[msg._id] ?? msg.adminNote ?? ""}
                        onChange={(e) =>
                          setNoteInputs((p) => ({
                            ...p,
                            [msg._id]: e.target.value,
                          }))
                        }
                        placeholder="Add an internal note…"
                        className="mt-1 w-full resize-none rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                      />
                      {noteInputs[msg._id] !== undefined &&
                        noteInputs[msg._id] !== msg.adminNote && (
                          <button
                            disabled={acting === msg._id}
                            onClick={() => saveNote(msg._id)}
                            className="mt-2 rounded-lg border border-neutral-300 px-4 py-1.5 text-xs font-medium text-neutral-700 hover:border-emerald-500"
                          >
                            Save note
                          </button>
                        )}
                    </div>

                    {/* Delete */}
                    <div className="flex justify-end">
                      <button
                        disabled={acting === msg._id}
                        onClick={() => remove(msg._id)}
                        className="rounded-lg border border-red-200 px-4 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Delete message
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {data && data.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm disabled:opacity-40 hover:border-emerald-500"
          >
            Previous
          </button>
          <span className="px-3 text-sm text-neutral-500">
            Page {page} of {data.pages}
          </span>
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