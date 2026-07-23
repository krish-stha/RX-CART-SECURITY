"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { api, ApiError } from "@/lib/api";
import { Medicine, Category } from "@/lib/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

interface MedicineForm {
  name: string;
  genericName: string;
  description: string;
  categoryId: string;
  price: string;
  stock: string;
  requiresPrescription: boolean;
  maxQtyPerOrder: string;
  maxQtyPer30Days: string;
  dosageForm: string;
  strength: string;
  imageFile: File | null;
  imagePreview: string;
}

const DOSAGE_FORMS = ["tablet", "capsule", "syrup", "inhaler", "cream", "injection", "drops", "other"];

const emptyForm = (): MedicineForm => ({
  name: "",
  genericName: "",
  description: "",
  categoryId: "",
  price: "",
  stock: "",
  requiresPrescription: false,
  maxQtyPerOrder: "10",
  maxQtyPer30Days: "",
  dosageForm: "tablet",
  strength: "",
  imageFile: null,
  imagePreview: "",
});

function MedicinesAdmin() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState<MedicineForm>(emptyForm());
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) q.set("search", search);
      const data = await api<{ items: Medicine[]; total: number }>(
        `/admin/medicines?${q}`
      );
      setMedicines(data.items);
      setTotal(data.total);
    } catch {
      setError("Failed to load medicines");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api<{ categories: Category[] }>("/categories")
      .then((d) => setCategories(d.categories))
      .catch(() => {});
  }, []);

  const openEdit = (m: Medicine) => {
    setForm({
      name: m.name,
      genericName: m.genericName,
      description: m.description,
      categoryId: m.category?._id ?? "",
      price: String(m.price),
      stock: String(m.stock),
      requiresPrescription: m.requiresPrescription,
      maxQtyPerOrder: String(m.maxQtyPerOrder),
      maxQtyPer30Days: m.maxQtyPer30Days ? String(m.maxQtyPer30Days) : "",
      dosageForm: m.dosageForm,
      strength: m.strength ?? "",
      imageFile: null,
      imagePreview: m.imageUrl ?? "",
    });
    setEditing(m._id);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const resetForm = () => {
    setForm(emptyForm());
    setEditing(null);
    setShowForm(false);
    setError("");
    setSuccess("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      let imageUrl: string | undefined = form.imagePreview || undefined;

      // If a new file was selected, upload it as base64
      if (form.imageFile) {
        const reader = new FileReader();
        imageUrl = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(form.imageFile!);
        });
      }

      const body: Record<string, unknown> = {
        name: form.name,
        genericName: form.genericName,
        description: form.description,
        categoryId: form.categoryId,
        price: Number(form.price),
        stock: Number(form.stock),
        requiresPrescription: form.requiresPrescription,
        maxQtyPerOrder: Number(form.maxQtyPerOrder),
        dosageForm: form.dosageForm,
      };
      if (form.strength) body.strength = form.strength;
      if (form.maxQtyPer30Days) body.maxQtyPer30Days = Number(form.maxQtyPer30Days);
      if (imageUrl) body.imageUrl = imageUrl;

      if (editing) {
        await api(`/admin/medicines/${editing}`, { method: "PATCH", body });
        setSuccess("Medicine updated.");
      } else {
        await api("/admin/medicines", { method: "POST", body });
        setSuccess("Medicine created.");
      }
      resetForm();
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (m: Medicine) => {
    try {
      await api(`/admin/medicines/${m._id}/active`, {
        method: "PATCH",
        body: { isActive: !m.isActive },
      });
      load();
    } catch {
      setError("Failed to update medicine status");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Medicines</h1>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>
          + Add medicine
        </Button>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
      {success && (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>
      )}

      {/* Form */}
      {showForm && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="font-medium">{editing ? "Edit medicine" : "New medicine"}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Generic name" value={form.genericName} onChange={(e) => setForm({ ...form, genericName: e.target.value })} />
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-neutral-900">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-900">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                <option value="">Select category…</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-900">Dosage form</label>
              <select
                value={form.dosageForm}
                onChange={(e) => setForm({ ...form, dosageForm: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                {DOSAGE_FORMS.map((f) => (
                  <option key={f} value={f} className="capitalize">{f}</option>
                ))}
              </select>
            </div>
            <Input label="Strength (e.g. 500 mg)" value={form.strength} onChange={(e) => setForm({ ...form, strength: e.target.value })} />
            <Input label="Price (Rs)" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <Input label="Stock" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            <Input label="Max qty per order" type="number" value={form.maxQtyPerOrder} onChange={(e) => setForm({ ...form, maxQtyPerOrder: e.target.value })} />
            <Input label="Max qty per 30 days (optional)" type="number" value={form.maxQtyPer30Days} onChange={(e) => setForm({ ...form, maxQtyPer30Days: e.target.value })} />

            {/* Image upload */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-neutral-900">
                Product image
              </label>
              <div className="mt-1.5 flex items-start gap-4">
                {/* Preview */}
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
                  {form.imagePreview ? (
                    <img src={form.imagePreview} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-2xl text-neutral-300">
                      📷
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 2 * 1024 * 1024) {
                        setError("Image must be under 2 MB");
                        return;
                      }
                      const url = URL.createObjectURL(file);
                      setForm({ ...form, imageFile: file, imagePreview: url });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-lg border border-dashed border-neutral-300 px-4 py-2.5 text-sm text-neutral-600 hover:border-neutral-500 hover:text-neutral-900"
                  >
                    {form.imagePreview ? "Change image" : "Upload image"}
                  </button>
                  {form.imagePreview && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, imageFile: null, imagePreview: "" })}
                      className="ml-2 text-sm text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                  <p className="mt-1.5 text-xs text-neutral-400">
                    JPEG, PNG, WEBP · max 2 MB
                  </p>
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.requiresPrescription}
                  onChange={(e) => setForm({ ...form, requiresPrescription: e.target.checked })}
                  className="h-4 w-4 accent-emerald-500"
                />
                Requires prescription
              </label>
            </div>
          </div>
          <div className="mt-5 flex gap-2">
            <Button loading={saving} onClick={save}>
              {editing ? "Save changes" : "Create medicine"}
            </Button>
            <Button variant="ghost" onClick={resetForm}>Cancel</Button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="flex items-center gap-3">
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search medicines…"
          className="w-full max-w-sm rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        />
        <span className="text-sm text-neutral-500">{total} medicines</span>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-neutral-100" />
          ))}
        </div>
      ) : (
        <ul className="space-y-2">
          {medicines.map((m) => (
            <li
              key={m._id}
              className={`flex items-center gap-4 rounded-xl border px-4 py-3 ${
                m.isActive ? "border-neutral-200 bg-white" : "border-neutral-100 bg-neutral-50 opacity-60"
              }`}
            >
              {/* Thumbnail */}
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                {m.imageUrl ? (
                  <img src={m.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-lg font-semibold text-neutral-300">
                    {m.name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{m.name}</span>
                  {m.requiresPrescription && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">Rx</span>
                  )}
                  {!m.isActive && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Inactive</span>
                  )}
                </div>
                <p className="text-sm text-neutral-500">
                  Rs {m.price.toLocaleString()} · Stock {m.stock} · {m.dosageForm}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" className="h-8 px-3 text-xs" onClick={() => openEdit(m)}>
                  Edit
                </Button>
                {m.isActive ? (
                  <Button
                    variant="ghost"
                    className="h-8 px-3 text-xs text-red-600 hover:bg-red-50"
                    onClick={() => toggleActive(m)}
                  >
                    Deactivate
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="h-8 px-3 text-xs text-emerald-600 hover:bg-emerald-50"
                    onClick={() => toggleActive(m)}
                  >
                    Activate
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-neutral-500">
            Page {page} of {Math.ceil(total / 20)}
          </span>
          <Button variant="outline" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

export default function AdminMedicinesPage() {
  return (
    <RequireAuth roles={["admin"]}>
      <MedicinesAdmin />
    </RequireAuth>
  );
}