"use client";

import { useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";

interface ContactMessage {
  _id: string;
  subject: string;
  message: string;
  status: "unread" | "read" | "replied";
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
  referenceCode?: string;
}

const subjects = [
  "Question about my order",
  "Prescription review query",
  "Payment or refund issue",
  "Account or login problem",
  "Medicine availability",
  "Report a safety concern",
  "Other",
];

const StatusChip = ({ status }: { status: string }) => (
  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
    status === "replied"
      ? "bg-emerald-100 text-emerald-700"
      : status === "read"
        ? "bg-sky-100 text-sky-700"
        : "bg-amber-100 text-amber-700"
  }`}>
    {status === "replied" ? "Replied" : status === "read" ? "Being reviewed" : "Pending review"}
  </span>
);

const MessageCard = ({ msg }: { msg: ContactMessage }) => (
  <li className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
    <div className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-neutral-900">{msg.subject}</p>
          <p className="mt-0.5 text-xs text-neutral-400">
            Sent {formatDateTime(msg.createdAt)}
            {msg.referenceCode && (
              <span className="ml-2 font-mono text-neutral-300">· {msg.referenceCode}</span>
            )}
          </p>
        </div>
        <StatusChip status={msg.status} />
      </div>
      <p className="mt-3 rounded-lg bg-neutral-50 px-4 py-3 text-sm leading-relaxed text-neutral-700">
        {msg.message}
      </p>
    </div>
    {msg.adminReply ? (
      <div className="border-t border-emerald-100 bg-emerald-50 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          Reply from RxCart
          {msg.repliedAt && (
            <span className="ml-2 font-normal text-emerald-500">
              · {formatDateTime(msg.repliedAt)}
            </span>
          )}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-neutral-800">{msg.adminReply}</p>
      </div>
    ) : (
      <div className="border-t border-neutral-100 bg-neutral-50 px-5 py-3">
        <p className="text-xs text-neutral-400">
          We haven't replied yet , we aim to respond within 1 business day.
        </p>
      </div>
    )}
  </li>
);

export default function ContactPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"send" | "check">("send");

  // Send form
  const [form, setForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    subject: "",
    message: "",
  });
  const [referenceCode, setReferenceCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  // My messages (logged in)
  const [myMessages, setMyMessages] = useState<ContactMessage[] | null>(null);
  const [loadingMy, setLoadingMy] = useState(false);
  const [myError, setMyError] = useState("");

  // Reference code lookup (guest)
  const [refCode, setRefCode] = useState("");
  const [refMessage, setRefMessage] = useState<ContactMessage | null | undefined>(undefined);
  const [lookingUp, setLookingUp] = useState(false);
  const [refError, setRefError] = useState("");

  const handleSubmit = async () => {
    setSendError("");
    if (!form.name || !form.email || !form.subject || !form.message) {
      setSendError("Please fill in all fields.");
      return;
    }
    setSending(true);
    try {
      const res = await api<{ contact: ContactMessage; referenceCode: string }>(
        "/contact",
        { method: "POST", body: form }
      );
      setReferenceCode(res.referenceCode);
      setSubmitted(true);
      setMyMessages(null); // refresh my messages next time
    } catch (err) {
      setSendError(
        err instanceof ApiError ? err.message : "Failed to send. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(referenceCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadMyMessages = async () => {
    setMyError("");
    setLoadingMy(true);
    try {
      const data = await api<{ messages: ContactMessage[] }>("/contact/my");
      setMyMessages(data.messages);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setMyError("You need to be logged in to view your messages.");
      } else {
        setMyError("Could not fetch messages. Please try again.");
      }
    } finally {
      setLoadingMy(false);
    }
  };

  const lookupByCode = async () => {
    setRefError("");
    setRefMessage(undefined);
    const code = refCode.trim().toUpperCase();
    if (!code.startsWith("RXC-MSG-") || code.length < 12) {
      setRefError("Enter a valid reference code (e.g. RXC-MSG-A3F2C819).");
      return;
    }
    setLookingUp(true);
    try {
      const data = await api<{ message: ContactMessage | null }>(`/contact/ref/${code}`);
      setRefMessage(data.message ?? null);
    } catch {
      setRefError("Could not look up that code. Please try again.");
    } finally {
      setLookingUp(false);
    }
  };

  const handleTabCheck = () => {
    setTab("check");
    if (user && myMessages === null && !loadingMy) {
      loadMyMessages();
    }
  };

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="border-b border-neutral-100 bg-gradient-to-br from-emerald-50 via-white to-white px-4 py-16">
        <div className="mx-auto max-w-2xl">
          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-700">
            Contact
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
            We're here to help
          </h1>
          <p className="mt-4 text-neutral-600">
            Questions about an order, a prescription, or anything else , send us
            a message and we'll get back to you within one business day.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="grid gap-12 sm:grid-cols-5">

          {/* Left info */}
          <div className="sm:col-span-2">
            <h2 className="font-semibold text-neutral-900">Get in touch</h2>
            <div className="mt-6 space-y-5">
              {[
                { icon: "📍", title: "Address", body: "Kathmandu, Bagmati Province\nNepal" },
                { icon: "📧", title: "Email", body: "support@rxcart.com", href: "mailto:support@rxcart.com" },
                { icon: "📞", title: "Phone", body: "+977-1-XXXXXXX", sub: "Sun–Fri, 9am–6pm NPT" },
                { icon: "⏱", title: "Response time", body: "Within 1 business day", sub: "Urgent orders: same day" },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm">
                    {item.icon}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-neutral-900">{item.title}</p>
                    {item.href ? (
                      <a href={item.href} className="mt-0.5 text-sm text-emerald-600 hover:underline">{item.body}</a>
                    ) : (
                      <p className="mt-0.5 whitespace-pre-line text-sm text-neutral-600">{item.body}</p>
                    )}
                    {item.sub && <p className="text-xs text-neutral-400">{item.sub}</p>}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="text-sm font-medium text-neutral-900">Quick answers</p>
              <ul className="mt-3 space-y-2 text-sm text-emerald-600">
                <li><Link href="/account/orders" className="hover:underline">→ Track my order</Link></li>
                <li><Link href="/account/prescriptions" className="hover:underline">→ Check prescription status</Link></li>
                <li><Link href="/privacy" className="hover:underline">→ How we handle your data</Link></li>
                <li><Link href="/terms" className="hover:underline">→ Terms and conditions</Link></li>
              </ul>
            </div>
          </div>

          {/* Right: tabs */}
          <div className="sm:col-span-3">
            <div className="flex gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1">
              <button
                onClick={() => setTab("send")}
                className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
                  tab === "send" ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
                }`}
              >
                Send a message
              </button>
              <button
                onClick={handleTabCheck}
                className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${
                  tab === "check" ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
                }`}
              >
                {user ? "My messages" : "Check reply"}
              </button>
            </div>

            {/* ── Send tab ── */}
            {tab === "send" && (
              <div className="mt-5">
                {submitted ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                    <span className="text-4xl">✓</span>
                    <h3 className="mt-3 text-lg font-semibold text-emerald-900">Message sent!</h3>
                    <p className="mt-2 text-sm text-emerald-700">
                      We'll get back to you within one business day.
                    </p>

                    {/* Reference code , shown to everyone, extra important for guests */}
                    <div className="mt-5 rounded-xl border border-emerald-300 bg-white p-4 text-left">
                      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        Your reference code
                      </p>
                      <p className="mt-1 font-mono text-xl font-bold tracking-wider text-neutral-900">
                        {referenceCode}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {user
                          ? 'Save this code or use the "My messages" tab to check our reply.'
                          : "Save this code , you'll need it to check our reply. We won't ask for your email again."}
                      </p>
                      <button
                        onClick={copyCode}
                        className="mt-3 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-400"
                      >
                        {copied ? "Copied ✓" : "Copy code"}
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setSubmitted(false);
                        setReferenceCode("");
                        setForm({ name: user?.name ?? "", email: user?.email ?? "", subject: "", message: "" });
                      }}
                      className="mt-4 text-sm text-emerald-600 hover:underline"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="text-sm font-medium text-neutral-700">Your name</label>
                        <input
                          value={form.name}
                          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                          autoComplete="off"
                          placeholder="Hari Prasad"
                          className="mt-1 w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-neutral-700">Email address</label>
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                          autoComplete="off"
                          placeholder="hari@example.com"
                          className="mt-1 w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-neutral-700">Subject</label>
                      <select
                        value={form.subject}
                        onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
                      >
                        <option value="">Select a topic…</option>
                        {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-neutral-700">Message</label>
                      <textarea
                        value={form.message}
                        onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                        rows={5}
                        placeholder="Describe your question or issue in detail."
                        className="mt-1 w-full resize-none rounded-xl border border-neutral-300 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-700">
                      ⚠ For urgent medical concerns, do not use this form. Call emergency services.
                    </div>

                    {sendError && (
                      <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{sendError}</p>
                    )}

                    <button
                      onClick={handleSubmit}
                      disabled={sending || !form.name || !form.email || !form.subject || !form.message}
                      className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {sending ? "Sending…" : "Send message"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── Check reply tab ── */}
            {tab === "check" && (
              <div className="mt-5 space-y-5">

                {/* Logged in , show their messages */}
                {user ? (
                  <>
                    {loadingMy ? (
                      <div className="space-y-3">
                        {[1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-neutral-100" />)}
                      </div>
                    ) : myError ? (
                      <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{myError}</p>
                    ) : myMessages !== null && myMessages.length === 0 ? (
                      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-center">
                        <p className="text-neutral-500">You haven't sent any messages yet.</p>
                        <button onClick={() => setTab("send")} className="mt-2 text-sm text-emerald-600 hover:underline">
                          Send your first message →
                        </button>
                      </div>
                    ) : myMessages !== null ? (
                      <ul className="space-y-4">
                        {myMessages.map((msg) => <MessageCard key={msg._id} msg={msg} />)}
                      </ul>
                    ) : null}
                    {myMessages !== null && myMessages.length > 0 && (
                      <button
                        onClick={loadMyMessages}
                        className="w-full rounded-xl border border-neutral-200 py-2 text-sm text-neutral-500 hover:border-emerald-500 hover:text-emerald-600"
                      >
                        Refresh
                      </button>
                    )}
                  </>
                ) : (
                  /* Guest  reference code lookup */
                  <div className="space-y-4">
                    <p className="text-sm text-neutral-600">
                      Enter the reference code you received after sending your message.
                    </p>

                    <div className="flex gap-2">
                      <input
                        value={refCode}
                        onChange={(e) => setRefCode(e.target.value)}
                        autoComplete="off"
                        placeholder="RXC-MSG-A3F2C819"
                        onKeyDown={(e) => e.key === "Enter" && lookupByCode()}
                        className="flex-1 rounded-xl border border-neutral-300 px-4 py-2.5 font-mono text-sm outline-none focus:border-emerald-500"
                      />
                      <button
                        onClick={lookupByCode}
                        disabled={lookingUp}
                        className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {lookingUp ? "…" : "Check"}
                      </button>
                    </div>

                    {refError && (
                      <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{refError}</p>
                    )}

                    {refMessage === null && (
                      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-center">
                        <p className="text-neutral-500">No message found with that code.</p>
                        <p className="mt-1 text-xs text-neutral-400">Check the code and try again.</p>
                      </div>
                    )}

                    {refMessage && (
                      <ul>
                        <MessageCard msg={refMessage} />
                      </ul>
                    )}

                    <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-center">
                      <p className="text-xs text-neutral-500">
                        Have an account?{" "}
                        <Link href="/login" className="text-emerald-600 hover:underline">
                          Sign in
                        </Link>{" "}
                        to see all your messages without a code.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}