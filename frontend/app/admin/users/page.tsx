"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import { Paginated } from "@/lib/types";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { formatDate } from "@/lib/format";

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: "customer" | "pharmacist" | "admin";
  mfa?: { enabled: boolean };
  lockUntil?: string;
  createdAt: string;
}

const roleColor: Record<string, string> = {
  customer: "bg-indigo-50 text-indigo-600",
  pharmacist: "bg-emerald-50 text-emerald-600",
  admin: "bg-neutral-900 text-white",
};

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [data, setData] = useState<Paginated<AdminUser> | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(() => {
    api<Paginated<AdminUser>>(`/admin/users?page=${page}&limit=15`)
      .then(setData)
      .catch(() => {});
  }, [page]);

  useEffect(load, [load]);

  const changeRole = async (id: string, role: "customer" | "pharmacist") => {
    setError("");
    setActing(id);
    try {
      await api(`/admin/users/${id}/role`, { method: "PATCH", body: { role } });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Role change failed");
    } finally {
      setActing(null);
    }
  };

  return (
    <div>
      {error && (
        <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {data === null ? (
        <div className="h-64 animate-pulse rounded-2xl bg-neutral-100" />
      ) : (
        <ul className="space-y-2">
          {data.items.map((u) => {
            const locked = u.lockUntil && new Date(u.lockUntil) > new Date();
            const isSelf = u._id === me?.id;
            return (
              <li
                key={u._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-sm font-semibold text-neutral-600">
                    {u.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">
                        {u.name}
                        {isSelf && <span className="ml-1 text-neutral-400">(you)</span>}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          roleColor[u.role]
                        }`}
                      >
                        {u.role}
                      </span>
                      {u.mfa?.enabled && <Badge tone="neutral">MFA</Badge>}
                      {locked && <Badge tone="danger">Locked</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {u.email} · joined {formatDate(u.createdAt)}
                    </p>
                  </div>
                </div>

                {u.role !== "admin" && !isSelf && (
                  <div className="flex gap-2">
                    {u.role === "customer" ? (
                      <Button
                        variant="outline"
                        className="h-8 px-3 text-xs"
                        loading={acting === u._id}
                        onClick={() => changeRole(u._id, "pharmacist")}
                      >
                        Make pharmacist
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="h-8 px-3 text-xs"
                        loading={acting === u._id}
                        onClick={() => changeRole(u._id, "customer")}
                      >
                        Make customer
                      </Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {data && data.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="px-3 text-sm text-neutral-500">
            Page {page} of {data.pages}
          </span>
          <Button variant="outline" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}