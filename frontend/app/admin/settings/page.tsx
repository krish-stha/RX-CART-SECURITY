"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useSettings } from "@/context/SettingsContext";

interface SettingsForm {
  companyName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  payments: { cod: boolean; esewa: boolean; khalti: boolean };
}

export default function AdminSettings() {
  const initial = useSettings();
  const [form, setForm] = useState<SettingsForm>({
    companyName: initial.companyName,
    tagline: initial.tagline,
    supportEmail: initial.supportEmail,
    supportPhone: initial.supportPhone,
    address: initial.address,
    payments: initial.payments,
  });
  const [logo, setLogo] = useState(initial.logo);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm({
      companyName: initial.companyName,
      tagline: initial.tagline,
      supportEmail: initial.supportEmail,
      supportPhone: initial.supportPhone,
      address: initial.address,
      payments: initial.payments,
    });
    setLogo(initial.logo);
  }, [initial]);

  const save = async () => {
    setErr("");
    setMsg("");
    setSaving(true);
    try {
      await api("/settings", { method: "PATCH", body: form });
      setMsg("Settings saved. Refresh to see changes site-wide.");
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (file: File) => {
    setErr("");
    if (file.size > 300 * 1024) {
      setErr("Logo must be under 300 KB.");
      return;
    }
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await api<{ settings: { logo: string } }>("/settings/logo", {
        method: "POST",
        formData: fd,
      });
      setLogo(data.settings.logo);
      setMsg("Logo updated. Refresh to see it in the header.");
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Logo upload failed");
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="font-medium">Brand</h2>
        <div className="mt-5 flex items-center gap-4">
          <input
            ref={logoRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadLogo(f);
            }}
          />
          {logo ? (
            <img src={logo} alt="" className="h-16 w-16 rounded-xl border border-neutral-200 object-cover" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-neutral-900 text-2xl font-bold text-white">
              {form.companyName.charAt(0)}
            </span>
          )}
          <Button variant="outline" onClick={() => logoRef.current?.click()}>
            Upload logo
          </Button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Input
            id="company"
            label="Company name"
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
          />
          <Input
            id="tagline"
            label="Tagline"
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          />
          <Input
            id="email"
            label="Support email"
            value={form.supportEmail}
            onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
          />
          <Input
            id="phone"
            label="Support phone"
            value={form.supportPhone}
            onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
          />
          <Input
            id="address"
            label="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="sm:col-span-2"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="font-medium">Payment methods</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Toggle which options customers see at checkout.
        </p>
        <div className="mt-4 space-y-3">
          {([
            ["cod", "Cash on delivery"],
            ["esewa", "eSewa"],
            ["khalti", "Khalti"],
          ] as const).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between rounded-lg border border-neutral-200 px-4 py-3"
            >
              <span className="text-sm font-medium">{label}</span>
              <input
                type="checkbox"
                checked={form.payments[key]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    payments: { ...form.payments, [key]: e.target.checked },
                  })
                }
                className="h-5 w-5 accent-neutral-900"
              />
            </label>
          ))}
        </div>
      </section>

      {msg && (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {msg}
        </p>
      )}
      {err && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>
      )}

      <Button onClick={save} loading={saving}>
        Save settings
      </Button>

      {/* Content pages — links to the dedicated structured editor */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="font-medium">Content pages</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Edit the public About, Privacy, and Terms pages — hero text, sections,
          value cards, and everything else, matching the exact live layout.
        </p>
        <Link
          href="/admin/content"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-400"
        >
          Open content editor
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </Link>
      </section>
    </div>
  );
}