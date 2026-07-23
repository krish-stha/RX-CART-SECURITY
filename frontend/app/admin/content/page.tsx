"use client";

import { useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { api, ApiError } from "@/lib/api";
import Button from "@/components/ui/Button";

type Slug = "about" | "privacy" | "terms";

interface PrivacyData {
  lastUpdated: string;
  intro: string;
  sections: { id: string; title: string; items: { heading: string; body: string }[] }[];
}
interface TermsData {
  lastUpdated: string;
  intro: string;
  sections: { id: string; title: string; body: string }[];
}
interface AboutData {
  hero: { badge: string; title: string; body: string };
  mission: { whyTitle: string; whyParagraphs: string[]; whatTitle: string; whatParagraphs: string[] };
  values: { icon: string; title: string; body: string }[];
  team: { title: string; paragraphs: string[] };
  cta: { title: string; body: string };
}

const TABS: { slug: Slug; label: string; icon: string }[] = [
  { slug: "about", label: "About Us", icon: "ℹ️" },
  { slug: "privacy", label: "Privacy Policy", icon: "🔒" },
  { slug: "terms", label: "Terms & Conditions", icon: "📜" },
];

const inputClass =
  "mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500";
const textareaClass = inputClass + " resize-y";

function ContentManager() {
  const [tab, setTab] = useState<Slug>("about");
  const [about, setAbout] = useState<AboutData | null>(null);
  const [privacy, setPrivacy] = useState<PrivacyData | null>(null);
  const [terms, setTerms] = useState<TermsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api<{ pages: { slug: Slug; data: unknown }[] }>("/pages")
      .then((d) => {
        d.pages.forEach((p) => {
          if (p.slug === "about") setAbout(p.data as AboutData);
          if (p.slug === "privacy") setPrivacy(p.data as PrivacyData);
          if (p.slug === "terms") setTerms(p.data as TermsData);
        });
      })
      .catch(() => setError("Failed to load pages"))
      .finally(() => setLoading(false));
  }, []);

  const save = async (slug: Slug, data: unknown) => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api(`/pages/${slug}`, { method: "PATCH", body: { data } });
      setSuccess("Saved. Changes are live immediately.");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-neutral-100" />;

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Site content</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Edit About Us, Privacy Policy, and Terms & Conditions. Layout stays the same — only the text changes.
      </p>

      <div className="mt-6 flex gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1">
        {TABS.map((t) => (
          <button
            key={t.slug}
            onClick={() => { setTab(t.slug); setError(""); setSuccess(""); }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors ${
              tab === t.slug ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
            }`}
          >
            <span>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="mt-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>}

      <div className="mt-6">
        {tab === "about" && about && (
          <AboutEditor data={about} setData={setAbout} onSave={() => save("about", about)} saving={saving} />
        )}
        {tab === "privacy" && privacy && (
          <PrivacyEditor data={privacy} setData={setPrivacy} onSave={() => save("privacy", privacy)} saving={saving} />
        )}
        {tab === "terms" && terms && (
          <TermsEditor data={terms} setData={setTerms} onSave={() => save("terms", terms)} saving={saving} />
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── About editor ───────────────────────── */

function AboutEditor({
  data, setData, onSave, saving,
}: { data: AboutData; setData: (d: AboutData) => void; onSave: () => void; saving: boolean }) {
  return (
    <div className="space-y-6">
      {/* Hero */}
      <Card title="Hero section">
        <Field label="Badge text">
          <input className={inputClass} value={data.hero.badge}
            onChange={(e) => setData({ ...data, hero: { ...data.hero, badge: e.target.value } })} />
        </Field>
        <Field label="Title">
          <input className={inputClass} value={data.hero.title}
            onChange={(e) => setData({ ...data, hero: { ...data.hero, title: e.target.value } })} />
        </Field>
        <Field label="Body">
          <textarea rows={3} className={textareaClass} value={data.hero.body}
            onChange={(e) => setData({ ...data, hero: { ...data.hero, body: e.target.value } })} />
        </Field>
      </Card>

      {/* Mission */}
      <Card title="Mission — two columns">
        <Field label="Left column title">
          <input className={inputClass} value={data.mission.whyTitle}
            onChange={(e) => setData({ ...data, mission: { ...data.mission, whyTitle: e.target.value } })} />
        </Field>
        {data.mission.whyParagraphs.map((p, i) => (
          <Field key={i} label={`Left paragraph ${i + 1}`}>
            <textarea rows={3} className={textareaClass} value={p}
              onChange={(e) => {
                const next = [...data.mission.whyParagraphs];
                next[i] = e.target.value;
                setData({ ...data, mission: { ...data.mission, whyParagraphs: next } });
              }} />
          </Field>
        ))}
        <Field label="Right column title">
          <input className={inputClass} value={data.mission.whatTitle}
            onChange={(e) => setData({ ...data, mission: { ...data.mission, whatTitle: e.target.value } })} />
        </Field>
        {data.mission.whatParagraphs.map((p, i) => (
          <Field key={i} label={`Right paragraph ${i + 1}`}>
            <textarea rows={3} className={textareaClass} value={p}
              onChange={(e) => {
                const next = [...data.mission.whatParagraphs];
                next[i] = e.target.value;
                setData({ ...data, mission: { ...data.mission, whatParagraphs: next } });
              }} />
          </Field>
        ))}
      </Card>

      {/* Values */}
      <Card title="How we operate — value cards">
        {data.values.map((v, i) => (
          <div key={i} className="mb-4 rounded-lg border border-neutral-200 p-4">
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <Field label="Icon">
                <input className={inputClass} value={v.icon}
                  onChange={(e) => {
                    const next = [...data.values];
                    next[i] = { ...v, icon: e.target.value };
                    setData({ ...data, values: next });
                  }} />
              </Field>
              <Field label="Title">
                <input className={inputClass} value={v.title}
                  onChange={(e) => {
                    const next = [...data.values];
                    next[i] = { ...v, title: e.target.value };
                    setData({ ...data, values: next });
                  }} />
              </Field>
            </div>
            <Field label="Body">
              <textarea rows={2} className={textareaClass} value={v.body}
                onChange={(e) => {
                  const next = [...data.values];
                  next[i] = { ...v, body: e.target.value };
                  setData({ ...data, values: next });
                }} />
            </Field>
          </div>
        ))}
      </Card>

      {/* Team */}
      <Card title="Team section">
        <Field label="Title">
          <input className={inputClass} value={data.team.title}
            onChange={(e) => setData({ ...data, team: { ...data.team, title: e.target.value } })} />
        </Field>
        {data.team.paragraphs.map((p, i) => (
          <Field key={i} label={`Paragraph ${i + 1}`}>
            <textarea rows={3} className={textareaClass} value={p}
              onChange={(e) => {
                const next = [...data.team.paragraphs];
                next[i] = e.target.value;
                setData({ ...data, team: { ...data.team, paragraphs: next } });
              }} />
          </Field>
        ))}
      </Card>

      {/* CTA */}
      <Card title="Call to action">
        <Field label="Title">
          <input className={inputClass} value={data.cta.title}
            onChange={(e) => setData({ ...data, cta: { ...data.cta, title: e.target.value } })} />
        </Field>
        <Field label="Body">
          <textarea rows={2} className={textareaClass} value={data.cta.body}
            onChange={(e) => setData({ ...data, cta: { ...data.cta, body: e.target.value } })} />
        </Field>
      </Card>

      <div className="flex items-center gap-3">
        <Button loading={saving} onClick={onSave}>Save changes</Button>
        <a href="/about" target="_blank" rel="noopener noreferrer" className="text-sm text-neutral-500 hover:underline">
          View live page →
        </a>
      </div>
    </div>
  );
}

/* ───────────────────────── Privacy editor ───────────────────────── */

function PrivacyEditor({
  data, setData, onSave, saving,
}: { data: PrivacyData; setData: (d: PrivacyData) => void; onSave: () => void; saving: boolean }) {
  return (
    <div className="space-y-6">
      <Card title="Header">
        <Field label="Last updated">
          <input className={inputClass} value={data.lastUpdated}
            onChange={(e) => setData({ ...data, lastUpdated: e.target.value })} />
        </Field>
        <Field label="Intro paragraph">
          <textarea rows={3} className={textareaClass} value={data.intro}
            onChange={(e) => setData({ ...data, intro: e.target.value })} />
        </Field>
      </Card>

      {data.sections.map((section, si) => (
        <Card key={section.id} title={section.title}>
          <Field label="Section title">
            <input className={inputClass} value={section.title}
              onChange={(e) => {
                const next = [...data.sections];
                next[si] = { ...section, title: e.target.value };
                setData({ ...data, sections: next });
              }} />
          </Field>
          {section.items.map((item, ii) => (
            <div key={ii} className="mt-3 rounded-lg border border-neutral-200 p-3">
              <Field label="Heading">
                <input className={inputClass} value={item.heading}
                  onChange={(e) => {
                    const next = [...data.sections];
                    const items = [...next[si].items];
                    items[ii] = { ...item, heading: e.target.value };
                    next[si] = { ...next[si], items };
                    setData({ ...data, sections: next });
                  }} />
              </Field>
              <Field label="Body">
                <textarea rows={3} className={textareaClass} value={item.body}
                  onChange={(e) => {
                    const next = [...data.sections];
                    const items = [...next[si].items];
                    items[ii] = { ...item, body: e.target.value };
                    next[si] = { ...next[si], items };
                    setData({ ...data, sections: next });
                  }} />
              </Field>
            </div>
          ))}
        </Card>
      ))}

      <div className="flex items-center gap-3">
        <Button loading={saving} onClick={onSave}>Save changes</Button>
        <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-sm text-neutral-500 hover:underline">
          View live page →
        </a>
      </div>
    </div>
  );
}

/* ───────────────────────── Terms editor ───────────────────────── */

function TermsEditor({
  data, setData, onSave, saving,
}: { data: TermsData; setData: (d: TermsData) => void; onSave: () => void; saving: boolean }) {
  return (
    <div className="space-y-6">
      <Card title="Header">
        <Field label="Last updated">
          <input className={inputClass} value={data.lastUpdated}
            onChange={(e) => setData({ ...data, lastUpdated: e.target.value })} />
        </Field>
        <Field label="Intro paragraph">
          <textarea rows={3} className={textareaClass} value={data.intro}
            onChange={(e) => setData({ ...data, intro: e.target.value })} />
        </Field>
      </Card>

      {data.sections.map((section, si) => (
        <Card key={section.id} title={section.title}>
          <Field label="Section title">
            <input className={inputClass} value={section.title}
              onChange={(e) => {
                const next = [...data.sections];
                next[si] = { ...section, title: e.target.value };
                setData({ ...data, sections: next });
              }} />
          </Field>
          <Field label="Body">
            <textarea rows={4} className={textareaClass} value={section.body}
              onChange={(e) => {
                const next = [...data.sections];
                next[si] = { ...section, body: e.target.value };
                setData({ ...data, sections: next });
              }} />
          </Field>
        </Card>
      ))}

      <div className="flex items-center gap-3">
        <Button loading={saving} onClick={onSave}>Save changes</Button>
        <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-sm text-neutral-500 hover:underline">
          View live page →
        </a>
      </div>
    </div>
  );
}

/* ───────────────────────── Shared UI bits ───────────────────────── */

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5">
      <h3 className="font-medium text-neutral-900">{title}</h3>
      <div className="mt-4 space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-neutral-500">{label}</label>
      {children}
    </div>
  );
}

export default function AdminContentPage() {
  return (
    <RequireAuth roles={["admin"]}>
      <ContentManager />
    </RequireAuth>
  );
}