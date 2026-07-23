import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

interface TermsData {
  lastUpdated: string;
  intro: string;
  sections: { id: string; title: string; body: string }[];
}

async function getData(): Promise<TermsData> {
  try {
    const res = await fetch(`${API_URL}/pages/public/terms`, { cache: "no-store" });
    const json = await res.json();
    return json.data.data as TermsData;
  } catch {
    return { lastUpdated: "", intro: "", sections: [] };
  }
}

export default async function TermsPage() {
  const { lastUpdated, intro, sections } = await getData();

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="border-b border-neutral-100 bg-gradient-to-br from-emerald-50 via-white to-white px-4 py-16">
        <div className="mx-auto max-w-3xl">
          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-700">
            Legal
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
            Terms and Conditions
          </h1>
          <p className="mt-4 text-neutral-600">Last updated: {lastUpdated}</p>
          <p className="mt-3 leading-relaxed text-neutral-600">{intro}</p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="grid gap-8 sm:grid-cols-4">
          {/* Table of contents */}
          <aside className="sm:col-span-1">
            <div className="sticky top-8">
              <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                Contents
              </p>
              <ul className="mt-3 space-y-2">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="text-sm text-emerald-600 hover:underline">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-xl border border-neutral-200 p-3">
                <p className="text-xs text-neutral-500">Also see our</p>
                <Link href="/privacy" className="mt-1 block text-xs font-medium text-emerald-600 hover:underline">
                  Privacy Policy →
                </Link>
              </div>
            </div>
          </aside>

          {/* Content */}
          <main className="sm:col-span-3">
            <div className="space-y-10">
              {sections.map((section, idx) => (
                <section key={section.id} id={section.id} className="border-b border-neutral-100 pb-10 last:border-0">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                      {idx + 1}
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-neutral-900">{section.title}</h2>
                      <p className="mt-2 leading-relaxed text-neutral-600">{section.body}</p>
                    </div>
                  </div>
                </section>
              ))}

              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
                <p className="text-sm font-medium text-neutral-900">Questions about these terms?</p>
                <p className="mt-1 text-sm text-neutral-600">
                  If anything here is unclear or you'd like clarification, please{" "}
                  <Link href="/contact" className="text-emerald-600 hover:underline">
                    get in touch
                  </Link>
                  . We'd rather you understand what you're agreeing to.
                </p>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}