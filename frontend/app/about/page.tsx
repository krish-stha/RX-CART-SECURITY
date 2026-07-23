import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

interface AboutData {
  hero: { badge: string; title: string; body: string };
  mission: {
    whyTitle: string;
    whyParagraphs: string[];
    whatTitle: string;
    whatParagraphs: string[];
  };
  values: { icon: string; title: string; body: string }[];
  team: { title: string; paragraphs: string[] };
  cta: { title: string; body: string };
}

async function getData(): Promise<AboutData | null> {
  try {
    const res = await fetch(`${API_URL}/pages/public/about`, { cache: "no-store" });
    const json = await res.json();
    return json.data.data as AboutData;
  } catch {
    return null;
  }
}

export default async function AboutPage() {
  const data = await getData();
  if (!data) return null;
  const { hero, mission, values, team, cta } = data;

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="border-b border-neutral-100 bg-gradient-to-br from-emerald-50 via-white to-white px-4 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-700">
            {hero.badge}
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            {hero.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-neutral-600">{hero.body}</p>
        </div>
      </section>

      {/* Mission */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <div className="grid gap-12 sm:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
              {mission.whyTitle}
            </h2>
            {mission.whyParagraphs.map((p, i) => (
              <p key={i} className="mt-4 leading-relaxed text-neutral-600">{p}</p>
            ))}
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
              {mission.whatTitle}
            </h2>
            {mission.whatParagraphs.map((p, i) => (
              <p key={i} className="mt-4 leading-relaxed text-neutral-600">{p}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="border-y border-neutral-100 bg-neutral-50 px-4 py-16">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
            How we operate
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {values.map((item) => (
              <div key={item.title} className="rounded-2xl bg-white p-5 shadow-sm">
                <span className="text-2xl">{item.icon}</span>
                <h3 className="mt-3 font-semibold text-neutral-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">{team.title}</h2>
        {team.paragraphs.map((p, i) => (
          <p key={i} className="mt-4 max-w-2xl leading-relaxed text-neutral-600">{p}</p>
        ))}
      </section>

      {/* CTA */}
      <section className="border-t border-neutral-100 bg-emerald-50 px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold text-neutral-900">{cta.title}</h2>
          <p className="mt-3 text-neutral-600">{cta.body}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-400">
              Contact us
            </Link>
            <Link href="/medicines" className="rounded-full border border-neutral-300 px-6 py-2.5 text-sm font-semibold text-neutral-700 hover:border-emerald-500">
              Browse medicines
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}