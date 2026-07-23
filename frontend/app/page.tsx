"use server";

import Link from "next/link";
import { Medicine, Paginated, ApiEnvelope, Category } from "@/lib/types";
import HeroActions from "@/components/HeroActions";
import MfaBanner from "@/components/MfaBanner";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

async function getData() {
  try {
    const [medsRes, catsRes] = await Promise.all([
      fetch(`${API_URL}/medicines?limit=8`, { cache: "no-store" }),
      fetch(`${API_URL}/categories`, { cache: "no-store" }),
    ]);
    const meds: ApiEnvelope<Paginated<Medicine>> = await medsRes.json();
    const cats: ApiEnvelope<{ categories: Category[] }> = await catsRes.json();
    return {
      medicines: meds.data?.items ?? [],
      categories: cats.data?.categories ?? [],
    };
  } catch {
    return { medicines: [], categories: [] };
  }
}

export default async function HomePage() {
  const { medicines, categories } = await getData();
  const otc = medicines.filter((m) => !m.requiresPrescription).slice(0, 4);
  const rx = medicines.filter((m) => m.requiresPrescription).slice(0, 4);

  return (
    <div>
         <MfaBanner />
      {/* ── HERO ── */}
      <section
        className="relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
        }}
      >
        {/* Subtle dot grid pattern  no external dependency */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle, #ffffff 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Emerald glow blob */}
        <div
          className="absolute right-0 top-0 h-[600px] w-[600px] rounded-full opacity-10"
          style={{
            background:
              "radial-gradient(circle, #10b981 0%, transparent 70%)",
            transform: "translate(30%, -30%)",
          }}
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 lg:grid-cols-2 lg:py-32">
          {/* Left copy */}
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Pharmacist verified · Encrypted · Delivered 24/7
            </span>

            <h1 className="mt-6 text-5xl font-extrabold leading-[1.1] tracking-tight text-white lg:text-6xl">
              Medicines
              <br />
              <span
                style={{
                  background: "linear-gradient(90deg, #10b981, #34d399)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                delivered safe.
              </span>
            </h1>

            <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-400">
              Order over-the-counter essentials instantly. For prescription
              medicines, a licensed pharmacist reviews your prescription before
              anything ships.
            </p>

            <div className="mt-8">
              <HeroActions />
            </div>

            <div className="mt-10 flex flex-wrap gap-8 border-t border-white/10 pt-8">
              {[
                { n: "13+", l: "medicines in stock" },
                { n: "24h", l: "avg. review time" },
                { n: "100%", l: "pharmacist verified" },
              ].map((s) => (
                <div key={s.l}>
                  <p className="text-2xl font-bold text-white">{s.n}</p>
                  <p className="text-sm text-slate-400">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right medicine visual cards */}
          <div className="hidden lg:grid grid-cols-2 gap-4">
            {[
              { emoji: "💊", name: "Paracetamol", type: "Pain Relief", badge: "OTC", color: "emerald" },
              { emoji: "🧴", name: "Antiseptic Cream", type: "First Aid", badge: "OTC", color: "emerald" },
              { emoji: "💉", name: "Amoxicillin", type: "Antibiotics", badge: "Rx", color: "indigo" },
              { emoji: "🫁", name: "Salbutamol", type: "Chronic Care", badge: "Rx", color: "indigo" },
            ].map((card, i) => (
              <div
                key={card.name}
                className={`rounded-2xl border p-5 backdrop-blur-sm ${
                  i === 0 ? "mt-6" : i === 2 ? "mt-0" : ""
                } ${
                  card.color === "indigo"
                    ? "border-indigo-500/30 bg-indigo-950/40"
                    : "border-emerald-500/30 bg-emerald-950/30"
                }`}
              >
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${
                    card.color === "indigo"
                      ? "bg-indigo-500 text-white"
                      : "bg-emerald-500 text-white"
                  }`}
                >
                  {card.badge}
                </span>
                <div className="mt-3 text-4xl">{card.emoji}</div>
                <p className="mt-2 font-semibold text-white">{card.name}</p>
                <p className="text-xs text-slate-400">{card.type}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="border-b border-neutral-200 bg-neutral-50 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
            How it works
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            From cart to doorstep
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: "01", emoji: "🛒", title: "Browse & add", body: "OTC items go straight to cart. Prescription items are clearly marked in purple." },
              { step: "02", emoji: "📄", title: "Upload prescription", body: "Take a clear photo of your doctor's prescription and upload it from the cart." },
              { step: "03", emoji: "⚕️", title: "Pharmacist reviews", body: "A licensed pharmacist checks your prescription, usually within a few hours." },
              { step: "04", emoji: "🚚", title: "Delivered to you", body: "Once approved, pay and your medicines are dispatched same day." },
            ].map((card) => (
              <div key={card.step} className="rounded-2xl border border-neutral-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{card.emoji}</span>
                  <span className="text-xs font-bold text-neutral-200">{card.step}</span>
                </div>
                <h3 className="mt-4 font-semibold">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-500">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CATEGORIES ── */}
      {categories.length > 0 && (
        <section className="py-12">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-end justify-between">
              <h2 className="text-xl font-semibold tracking-tight">Shop by category</h2>
              <Link href="/medicines" className="text-sm text-neutral-500 hover:text-neutral-900">
                All medicines →
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              {categories.map((c) => (
                <Link
                  key={c._id}
                  href={`/medicines?category=${c.slug}`}
                  className="rounded-full border border-neutral-300 px-5 py-2 text-sm font-medium text-neutral-700 transition-all hover:border-neutral-900 hover:bg-neutral-900 hover:text-white"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── OTC MEDICINES ── */}
      {otc.length > 0 && (
        <section className="border-t border-neutral-200 py-14">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                No prescription needed
              </span>
              <h2 className="text-xl font-semibold">Over-the-counter</h2>
            </div>
            <p className="mt-1 text-sm text-neutral-500">Add to cart and checkout , no approval needed.</p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {otc.map((m) => <MiniCard key={m._id} medicine={m} />)}
            </div>
          </div>
        </section>
      )}

      {/* ── RX MEDICINES ── */}
      {rx.length > 0 && (
        <section className="border-t border-neutral-200 py-14" style={{ background: "linear-gradient(180deg, #eef2ff 0%, #ffffff 100%)" }}>
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                Prescription required
              </span>
              <h2 className="text-xl font-semibold">Prescription medicines</h2>
            </div>
            <p className="mt-1 text-sm text-neutral-500">Upload your prescription at checkout. Pharmacist-approved before dispatch.</p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {rx.map((m) => <MiniCard key={m._id} medicine={m} isRx />)}
            </div>
          </div>
        </section>
      )}

      {/* ── TRUST ── */}
      <section className="border-t border-neutral-200 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="grid gap-10 lg:grid-cols-2">
            {/* Left  big visual */}
            <div
              className="flex items-center justify-center rounded-2xl p-12"
              style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)" }}
            >
              <div className="text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 text-5xl">
                  🔐
                </div>
                <p className="mt-4 text-2xl font-bold text-white">
                  AES-256-GCM
                </p>
                <p className="mt-2 text-sm text-slate-400">
                  Every prescription encrypted at rest
                </p>
                <div className="mt-6 space-y-2">
                  {["Magic-byte file verification", "Signed 5-minute document URLs", "90-day audit log retention", "Admin access explicitly blocked"].map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm text-slate-300">
                      <span className="text-emerald-400">✓</span>
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right  copy */}
            <div className="flex flex-col justify-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
                Why RxCart
              </p>
              <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
                Your medical documents
                <br />
                stay private. Always.
              </h2>
              <p className="mt-4 leading-relaxed text-neutral-600">
                Every prescription you upload is encrypted before it touches
                our servers. Only the reviewing pharmacist can open it  not
                even admins. After 90 days, the access log is automatically
                deleted.
              </p>
              <div className="mt-8 space-y-5">
                {[
                  { emoji: "🔒", title: "End-to-end encrypted", body: "Files are AES-256-GCM encrypted. A database leak reveals nothing readable." },
                  { emoji: "👁", title: "Every view is logged", body: "A timestamped audit trail records who opened your prescription and when." },
                  { emoji: "⚕️", title: "Pharmacist-only access", body: "Admin accounts are explicitly blocked from viewing medical documents." },
                ].map((f) => (
                  <div key={f.title} className="flex items-start gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-lg">
                      {f.emoji}
                    </span>
                    <div>
                      <p className="font-medium">{f.title}</p>
                      <p className="mt-0.5 text-sm text-neutral-500">{f.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section
        className="py-20"
        style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)" }}
      >
        <div className="mx-auto max-w-2xl px-4 text-center">
          <h2 className="text-3xl font-bold text-white">
            Medicine when you need it.
          </h2>
          <p className="mt-2 text-lg" style={{ color: "#10b981" }}>
            Not when you can get to a pharmacy.
          </p>
          <p className="mt-4 text-slate-400">
            Create an account in 30 seconds. No subscription, no hidden fees.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/register"
              className="rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-400"
            >
              Create free account
            </Link>
            <Link
              href="/medicines"
              className="rounded-lg border border-white/20 px-6 py-3 text-sm font-medium text-white hover:bg-white/10"
            >
              Browse medicines
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function MiniCard({ medicine, isRx = false }: { medicine: Medicine; isRx?: boolean }) {
  return (
    <Link
      href={`/medicines/${medicine.slug}`}
      className={`group overflow-hidden rounded-xl border bg-white transition-all hover:shadow-md ${
        isRx ? "border-indigo-200 hover:border-indigo-400" : "border-neutral-200 hover:border-neutral-900"
      }`}
    >
      <div className="relative aspect-square overflow-hidden bg-neutral-50">
        {medicine.imageUrl ? (
          <img
            src={medicine.imageUrl}
            alt={medicine.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className={`flex h-full items-center justify-center text-4xl font-bold ${isRx ? "bg-indigo-50 text-indigo-200" : "bg-neutral-50 text-neutral-200"}`}>
            {medicine.name.charAt(0)}
          </div>
        )}
        <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-xs font-bold ${isRx ? "bg-indigo-600 text-white" : "bg-emerald-500 text-white"}`}>
          {isRx ? "Rx" : "OTC"}
        </span>
      </div>
      <div className="p-3">
        <p className="truncate text-sm font-medium">{medicine.name}</p>
        <p className="mt-0.5 text-sm font-semibold">Rs {medicine.price.toLocaleString()}</p>
      </div>
    </Link>
  );
}