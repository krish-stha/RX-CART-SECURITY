"use client";

import {
  ChangeEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";
import {
  api,
  apiDownload,
  apiUpload,
  ApiError,
} from "@/lib/api";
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

interface ImportResult {
  totalRows: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  errors: Array<{
    row: number;
    email?: string;
    message: string;
  }>;
}

const roleColor: Record<string, string> = {
  customer: "bg-indigo-50 text-indigo-600",
  pharmacist: "bg-emerald-50 text-emerald-600",
  admin: "bg-neutral-900 text-white",
};

const saveBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

export default function AdminUsers() {
  const { user: me } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<Paginated<AdminUser> | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [acting, setActing] = useState<string | null>(null);
  const [transferring, setTransferring] = useState(false);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const load = useCallback(() => {
    api<Paginated<AdminUser>>(`/admin/users?page=${page}&limit=15`)
      .then(setData)
      .catch(() => {});
  }, [page]);

  useEffect(load, [load]);

  const changeRole = async (
    id: string,
    role: "customer" | "pharmacist"
  ) => {
    setError("");
    setSuccess("");
    setActing(id);
    try {
      await api(`/admin/users/${id}/role`, {
        method: "PATCH",
        body: { role },
      });
      load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Role change failed"
      );
    } finally {
      setActing(null);
    }
  };

  const download = async (
    path: string,
    successMessage: string
  ) => {
    setError("");
    setSuccess("");
    setTransferring(true);
    try {
      const result = await apiDownload(path);
      saveBlob(result.blob, result.filename);
      setSuccess(successMessage);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Download failed"
      );
    } finally {
      setTransferring(false);
    }
  };

  const chooseImport = () => {
    fileInput.current?.click();
  };

  const importCsv = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    setError("");
    setSuccess("");
    setImportResult(null);
    setTransferring(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append(
        "updateExisting",
        String(updateExisting)
      );

      const result = await apiUpload<ImportResult>(
        "/admin/users/import",
        formData
      );

      setImportResult(result);
      setSuccess("User import completed.");
      load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "User import failed"
      );
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div>
      <section className="mb-6 rounded-2xl border border-neutral-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">
              User data transfer
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-neutral-500">
              Export safe account data or import customer and pharmacist
              accounts from CSV. Password hashes, MFA secrets, backup codes,
              sessions, and tokens are never exported.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={transferring}
              onClick={() =>
                download(
                  "/admin/users/import-template",
                  "Import template downloaded."
                )
              }
            >
              Download template
            </Button>
            <Button
              variant="outline"
              disabled={transferring}
              onClick={() =>
                download(
                  "/admin/users/export",
                  "User export downloaded."
                )
              }
            >
              Export users
            </Button>
            <Button
              loading={transferring}
              onClick={chooseImport}
            >
              Import CSV
            </Button>
          </div>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={importCsv}
        />

        <label className="mt-4 flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={updateExisting}
            onChange={(event) =>
              setUpdateExisting(event.target.checked)
            }
            className="h-4 w-4 rounded border-neutral-300"
          />
          Update matching customer or pharmacist accounts
        </label>

        <p className="mt-2 text-xs text-neutral-500">
          New users require name, email, role, and a password of at least
          12 characters. Existing users are skipped unless update mode is
          enabled. Admin accounts cannot be imported or modified.
        </p>
      </section>

      {error && (
        <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="mb-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {success}
        </p>
      )}

      {importResult && (
        <section className="mb-6 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
          <div className="grid gap-3 sm:grid-cols-5">
            {[
              ["Rows", importResult.totalRows],
              ["Created", importResult.created],
              ["Updated", importResult.updated],
              ["Skipped", importResult.skipped],
              ["Failed", importResult.failed],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="rounded-lg bg-white p-3"
              >
                <p className="text-xs text-neutral-500">
                  {label}
                </p>
                <p className="mt-1 text-xl font-semibold">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {importResult.errors.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-red-700">
                Import errors
              </h3>
              <ul className="mt-2 max-h-48 space-y-1 overflow-auto text-xs text-red-700">
                {importResult.errors.map((item, index) => (
                  <li key={`${item.row}-${index}`}>
                    Row {item.row}
                    {item.email ? ` (${item.email})` : ""}:{" "}
                    {item.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {data === null ? (
        <div className="h-64 animate-pulse rounded-2xl bg-neutral-100" />
      ) : (
        <ul className="space-y-2">
          {data.items.map((u) => {
            const locked =
              u.lockUntil &&
              new Date(u.lockUntil) > new Date();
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
                        {isSelf && (
                          <span className="ml-1 text-neutral-400">
                            (you)
                          </span>
                        )}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          roleColor[u.role]
                        }`}
                      >
                        {u.role}
                      </span>
                      {u.mfa?.enabled && (
                        <Badge tone="neutral">MFA</Badge>
                      )}
                      {locked && (
                        <Badge tone="danger">Locked</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {u.email} Â· joined {formatDate(u.createdAt)}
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
                        onClick={() =>
                          changeRole(u._id, "pharmacist")
                        }
                      >
                        Make pharmacist
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="h-8 px-3 text-xs"
                        loading={acting === u._id}
                        onClick={() =>
                          changeRole(u._id, "customer")
                        }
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
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </Button>
          <span className="px-3 text-sm text-neutral-500">
            Page {page} of {data.pages}
          </span>
          <Button
            variant="outline"
            disabled={page >= data.pages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}