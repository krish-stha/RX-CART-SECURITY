import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

interface PrivacyData {
  lastUpdated: string;
  intro: string;
  sections: { id: string; title: string; items: { heading: string; body: string }[] }[];
}

async function getData(): Promise<PrivacyData> {
  try {
    const res = await fetch(`${API_URL}/pages/public/privacy`, { cache: "no-store" });
    const json = await res.json();
    return json.data.data as PrivacyData;
  } catch {
    return { lastUpdated: "", intro: "", sections: [] };
  }
}

export default async function PrivacyPage() {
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
            Privacy Policy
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
                <p className="text-xs text-neutral-500">Questions about this policy?</p>
                <Link href="/contact" className="mt-1 text-xs font-medium text-emerald-600 hover:underline">
                  Contact us →
                </Link>
              </div>
            </div>
          </aside>

          {/* Content */}
          <main className="sm:col-span-3">
            <div className="space-y-12">
              {sections.map((section) => (
                <section key={section.id} id={section.id}>
                  <h2 className="text-xl font-semibold text-neutral-900">{section.title}</h2>
                  <div className="mt-5 space-y-5">
                    {section.items.map((item) => (
                      <div key={item.heading}>
                        <h3 className="text-sm font-semibold text-neutral-800">{item.heading}</h3>
                        <p className="mt-1.5 leading-relaxed text-neutral-600">{item.body}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
                <h2 className="font-semibold text-neutral-900">Contact us about privacy</h2>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  For any privacy-related requests or questions — access, deletion, correction, or concerns — contact us at:
                </p>
                <p className="mt-3 text-sm">
                  <strong>Email:</strong>{" "}
                  <a href="mailto:privacy@rxcart.com" className="text-emerald-600 hover:underline">
                    privacy@rxcart.com
                  </a>
                </p>
                <p className="mt-1 text-sm text-neutral-600">RxCart, Kathmandu, Nepal</p>
              </section>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}