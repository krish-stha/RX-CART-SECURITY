"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import Button from "@/components/ui/Button";

type Action = "allow" | "block";
type Status = "active" | "disabled" | "expired";

interface Rule {
  id: string;
  network: string;
  family: 4 | 6;
  prefix: number;
  action: Action;
  priority: number;
  enabled: boolean;
  expiresAt?: string;
  note: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Result {
  items: Rule[];
  total: number;
  page: number;
  pages: number;
  summary: { active: number; blocked: number; allowed: number };
}

const emptyForm = {
  network: "",
  action: "block" as Action,
  priority: 100,
  enabled: true,
  expiresAt: "",
  note: "",
};

export default function IpAccessPage() {
  const [result, setResult] = useState<Result | null>(null);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<"" | Action>("");
  const [status, setStatus] = useState<"" | Status>("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const query = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (search) query.set("search", search);
    if (action) query.set("action", action);
    if (status) query.set("status", status);

    try {
      setError("");
      setResult(await api<Result>(`/admin/ip-access-rules?${query}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load rules");
    }
  }, [action, page, search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    const payload = {
      ...form,
      expiresAt: form.expiresAt
        ? new Date(form.expiresAt).toISOString()
        : "",
    };

    try {
      if (editing) {
        await api(`/admin/ip-access-rules/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
        setMessage("IP access rule updated.");
      } else {
        await api("/admin/ip-access-rules", {
          method: "POST",
          body: payload,
        });
        setMessage("IP access rule created.");
      }
      resetForm();
      await load();
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.message.includes("matches your current IP") &&
        window.confirm(
          "This block rule includes your current IP and may lock you out. Create it anyway?"
        )
      ) {
        try {
          const confirmed = { ...payload, confirmSelfBlock: true };
          if (editing) {
            await api(`/admin/ip-access-rules/${editing.id}`, {
              method: "PATCH",
              body: confirmed,
            });
          } else {
            await api("/admin/ip-access-rules", {
              method: "POST",
              body: confirmed,
            });
          }
          resetForm();
          await load();
          setMessage("Rule saved after self-block confirmation.");
        } catch (confirmedError) {
          setError(
            confirmedError instanceof Error
              ? confirmedError.message
              : "Could not save rule"
          );
        }
      } else {
        setError(err instanceof Error ? err.message : "Could not save rule");
      }
    } finally {
      setBusy(false);
    }
  };

  const edit = (rule: Rule) => {
    setEditing(rule);
    setForm({
      network: rule.network,
      action: rule.action,
      priority: rule.priority,
      enabled: rule.enabled,
      expiresAt: rule.expiresAt
        ? new Date(rule.expiresAt).toISOString().slice(0, 16)
        : "",
      note: rule.note,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggle = async (rule: Rule) => {
    try {
      await api(`/admin/ip-access-rules/${rule.id}`, {
        method: "PATCH",
        body: { enabled: !rule.enabled },
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update rule");
    }
  };

  const remove = async (rule: Rule) => {
    if (!window.confirm(`Delete ${rule.action} rule for ${rule.network}?`)) return;
    try {
      await api(`/admin/ip-access-rules/${rule.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete rule");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-emerald-600">Network security</p>
        <h1 className="mt-1 text-2xl font-semibold text-neutral-900">
          IP access rules
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Highest priority wins. When equal-priority rules conflict, allow wins.
          Disabled and expired rules are ignored.
        </p>
      </div>

      {result && (
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["Active rules", result.summary.active],
            ["Block rules", result.summary.blocked],
            ["Allow rules", result.summary.allowed],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-neutral-200 bg-white p-4">
              <p className="text-sm text-neutral-500">{label}</p>
              <p className="mt-1 text-2xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="rounded-xl border border-neutral-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">
            {editing ? "Edit rule" : "Create rule"}
          </h2>
          {editing && (
            <Button type="button" variant="ghost" onClick={resetForm}>
              Cancel
            </Button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm">
            <span className="mb-1 block font-medium">IP address or CIDR</span>
            <input
              required
              value={form.network}
              onChange={(e) => setForm({ ...form, network: e.target.value })}
              placeholder="203.0.113.7 or 10.0.0.0/24"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 outline-none focus:border-emerald-500"
            />
          </label>

          <label className="text-sm">
            <span className="mb-1 block font-medium">Action</span>
            <select
              value={form.action}
              onChange={(e) => setForm({ ...form, action: e.target.value as Action })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2.5"
            >
              <option value="block">Block</option>
              <option value="allow">Allow</option>
            </select>
          </label>

          <label className="text-sm">
            <span className="mb-1 block font-medium">Priority (0â€“1000)</span>
            <input
              type="number"
              min={0}
              max={1000}
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2.5"
            />
          </label>

          <label className="text-sm">
            <span className="mb-1 block font-medium">Expires</span>
            <input
              type="datetime-local"
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2.5"
            />
          </label>

          <label className="text-sm md:col-span-2">
            <span className="mb-1 block font-medium">Note</span>
            <input
              maxLength={300}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Reason, ticket, owner, or context"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2.5"
            />
          </label>
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
          />
          Enable immediately
        </label>

        <div className="mt-5">
          <Button disabled={busy} type="submit">
            {busy ? "Saving..." : editing ? "Update rule" : "Create rule"}
          </Button>
        </div>
      </form>

      <div className="rounded-xl border border-neutral-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 md:flex-row">
          <input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search network or note"
            className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2"
          />
          <select
            value={action}
            onChange={(e) => {
              setPage(1);
              setAction(e.target.value as "" | Action);
            }}
            className="rounded-lg border border-neutral-300 px-3 py-2"
          >
            <option value="">All actions</option>
            <option value="allow">Allow</option>
            <option value="block">Block</option>
          </select>
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as "" | Status);
            }}
            className="rounded-lg border border-neutral-300 px-3 py-2"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
            <option value="expired">Expired</option>
          </select>
        </div>

        {(error || message) && (
          <div className={`border-b p-4 text-sm ${error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
            {error || message}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-neutral-50 text-neutral-500">
              <tr>
                <th className="px-4 py-3">Network</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Note</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {result?.items.map((rule) => (
                <tr key={rule.id} className="border-t border-neutral-100">
                  <td className="px-4 py-3 font-mono">{rule.network}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${rule.action === "allow" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {rule.action}
                    </span>
                  </td>
                  <td className="px-4 py-3">{rule.priority}</td>
                  <td className="px-4 py-3">
                    {!rule.enabled ? "Disabled" : rule.active ? "Active" : "Expired"}
                  </td>
                  <td className="px-4 py-3">
                    {rule.expiresAt ? new Date(rule.expiresAt).toLocaleString() : "Never"}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3">{rule.note || "â€”"}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" onClick={() => edit(rule)}>Edit</Button>
                      <Button variant="outline" onClick={() => void toggle(rule)}>
                        {rule.enabled ? "Disable" : "Enable"}
                      </Button>
                      <Button variant="danger" onClick={() => void remove(rule)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
              {result?.items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-neutral-500">
                    No IP access rules found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {result && result.pages > 1 && (
          <div className="flex items-center justify-between border-t border-neutral-200 p-4">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-sm text-neutral-500">
              Page {result.page} of {result.pages}
            </span>
            <Button variant="outline" disabled={page >= result.pages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}