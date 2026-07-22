"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Medicine, Category, Paginated } from "@/lib/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import BackButton from "@/components/BackButton";

const emptyForm = {
  name: "",
  genericName: "",
  description: "",
  categoryId: "",
  price: "",
  stock: "",
  imageUrl: "",
  requiresPrescription: false,
  maxQtyPerOrder: "10",
  maxQtyPer30Days: "",
  dosageForm: "tablet",
  strength: "",
};

const dosageForms = [
  "tablet",
  "capsule",
  "syrup",
  "injection",
  "inhaler",
  "cream",
  "drops",
  "other",
];

export default function AdminMedicines() {
  const [data, setData] = useState<Paginated<Medicine> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const [editing, setEditing] = useState<Medicine | "new" | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    const q = new URLSearchParams({ page: String(page), limit: "10" });
    if (search) q.set("search", search);
    api<Paginated<Medicine>>(`/admin/medicines?${q.toString()}`)
      .then(setData)
      .catch(() => {});
  }, [page, search]);

  useEffect(load, [load]);
  useEffect(() => {
    api<{ categories: Category[] }>("/categories")
      .then((d) => setCategories(d.categories))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setError("");
    setEditing("new");
  };

  const openEdit = (m: Medicine) => {
    setForm({
      name: m.name,
      genericName: m.genericName,
      description: m.description,
      categoryId: m.category?._id ?? "",
      price: String(m.price),
      stock: String(m.stock),
      imageUrl: m.imageUrl ?? "",
      requiresPrescription: m.requiresPrescription,
      maxQtyPerOrder: String(m.maxQtyPerOrder),
      maxQtyPer30Days: m.maxQtyPer30Days ? String(m.maxQtyPer30Days) : "",
      dosageForm: m.dosageForm,
      strength: m.strength ?? "",
    });
    setError("");
    setEditing(m);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);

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
    if (form.maxQtyPer30Days) body.maxQtyPer30Days = Number(form.maxQtyPer30Days);
    if (form.strength) body.strength = form.strength;
    if (form.imageUrl) body.imageUrl = form.imageUrl;

    try {
      if (editing === "new") {
        await api("/admin/medicines", { method: "POST", body });
      } else if (editing) {
        await api(`/admin/medicines/${editing._id}`, { method: "PATCH", body });
      }
      setEditing(null);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (m: Medicine) => {
    await api(`/admin/medicines/${m._id}/active`, {
      method: "PATCH",
      body: { isActive: !m.isActive },
    });
    load();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackButton />
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search medicines…"
          className="w-64 rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-900"
        />
        <Button onClick={openCreate}>Add medicine</Button>
      </div>

      {editing && (
        <form
          onSubmit={save}
          className="mt-6 rounded-xl border border-neutral-900 p-6"
        >
          <h2 className="font-medium">
            {editing === "new" ? "New medicine" : `Edit - ${editing.name}`}
          </h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input
              id="name"
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              id="generic"
              label="Generic name"
              value={form.genericName}
              onChange={(e) => setForm({ ...form, genericName: e.target.value })}
              required
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Category</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                required
              >
                <option value="">Select…</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium">Dosage form</label>
              <select
                value={form.dosageForm}
                onChange={(e) => setForm({ ...form, dosageForm: e.target.value })}
                className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm capitalize outline-none focus:border-neutral-900"
              >
                {dosageForms.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <Input
              id="strength"
              label="Strength (e.g. 500 mg)"
              value={form.strength}
              onChange={(e) => setForm({ ...form, strength: e.target.value })}
            />
            <Input
              id="price"
              label="Price (Rs)"
              type="number"
              min="1"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <Input
              id="stock"
              label="Stock"
              type="number"
              min="0"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              required
            />
            <Input
              id="maxOrder"
              label="Max per order"
              type="number"
              min="1"
              value={form.maxQtyPerOrder}
              onChange={(e) =>
                setForm({ ...form, maxQtyPerOrder: e.target.value })
              }
              required
            />
            <Input
              id="max30"
              label="Max per 30 days (blank = no limit)"
              type="number"
              min="1"
              value={form.maxQtyPer30Days}
              onChange={(e) =>
                setForm({ ...form, maxQtyPer30Days: e.target.value })
              }

            
            />

            <Input
              id="imageUrl"
              label="Image URL"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="https://…"
            />
          </div>

          <div className="mt-4 space-y-1.5">
            <label className="block text-sm font-medium">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
            />
          </div>

          <label className="mt-4 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.requiresPrescription}
              onChange={(e) =>
                setForm({ ...form, requiresPrescription: e.target.checked })
              }
              className="h-4 w-4 accent-neutral-900"
            />
            Requires prescription
          </label>

          {error && (
            <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="mt-5 flex gap-2">
            <Button type="submit" loading={saving}>
              {editing === "new" ? "Create" : "Save changes"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {data === null ? (
        <div className="mt-6 h-64 animate-pulse rounded-xl bg-neutral-100" />
      ) : (
        <ul className="mt-6 divide-y divide-neutral-100 rounded-xl border border-neutral-200">
          {data.items.map((m) => (
            <li
              key={m._id}
              className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${
                m.isActive ? "" : "opacity-50"
              }`}
            >
                 {m.imageUrl && (
                <img
                  src={m.imageUrl}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-lg border border-neutral-200 object-cover"
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium">{m.name}</p>
                  {m.requiresPrescription && <Badge tone="dark">Rx</Badge>}
                  {!m.isActive && <Badge tone="danger">Inactive</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {m.genericName} · Rs {m.price.toLocaleString()} · stock{" "}
                  {m.stock}
                  {m.maxQtyPer30Days
                    ? ` · 30-day cap ${m.maxQtyPer30Days}`
                    : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="h-8 px-3 text-xs"
                  onClick={() => openEdit(m)}
                >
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
                    className="h-8 px-3 text-xs"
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

      {data && data.pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="px-3 text-sm text-neutral-500">
            Page {page} of {data.pages}
          </span>
          <Button
            variant="outline"
            disabled={page >= data.pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}