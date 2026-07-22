"use client";

import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="border-b border-neutral-100 bg-gradient-to-br from-emerald-50 via-white to-white px-4 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-emerald-700">
            About RxCart
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl">
            Pharmacy built around trust, not convenience
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-neutral-600">
            We started RxCart because getting medicines in Nepal shouldn't mean
            standing in queues, guessing at dosages, or handing your prescription
            to someone who barely glances at it. Every order on RxCart is reviewed
            by a licensed pharmacist  not a checkbox, an actual person.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <div className="grid gap-12 sm:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
              Why we exist
            </h2>
            <p className="mt-4 leading-relaxed text-neutral-600">
              Prescription medicines are prescription medicines for a reason , they
              can cause serious harm in the wrong hands, wrong doses, or wrong
              combinations. Most online pharmacies treat the prescription as a
              speed bump. We treat it as the most important part of the process.
            </p>
            <p className="mt-4 leading-relaxed text-neutral-600">
              Every prescription uploaded to RxCart is reviewed by a licensed
              pharmacist before the order moves forward. They check what the doctor
              authorised, flag anything unusual, and only approve the specific
              medicines on that document. No shortcuts.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
              What we actually do
            </h2>
            <p className="mt-4 leading-relaxed text-neutral-600">
              We're an online pharmacy serving Nepal. You can browse and order
              over-the-counter medicines without any extra steps. For prescription
              medicines, you upload your prescription, a pharmacist reviews it, and
              only then does your order go through.
            </p>
            <p className="mt-4 leading-relaxed text-neutral-600">
              We accept cash on delivery, eSewa, and Khalti. You get a tracking
              number the moment you place your order and can share a live status
              link with anyone  no account needed to check it.
            </p>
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
            {[
              {
                icon: "🩺",
                title: "Licensed pharmacist review",
                body: "Every prescription is reviewed by a real licensed pharmacist, not an algorithm. They authorise the specific medicines on the document , nothing more.",
              },
              {
                icon: "🔒",
                title: "Private by design",
                body: "Your prescriptions and medical documents are encrypted and stored securely. Only the reviewing pharmacist can see them , not our admins, not anyone else.",
              },
              {
                icon: "📦",
                title: "Real-time tracking",
                body: "You get a tracking link the moment you order. Share it with family, a caregiver, or anyone who needs to know where the delivery is.",
              },
              {
                icon: "🔄",
                title: "Fair refund policy",
                body: "If something goes wrong with your order, you have 7 days to request a refund. We review it promptly and process it back to your original payment method.",
              },
              {
                icon: "🚫",
                title: "Controlled medicine limits",
                body: "For medicines with abuse potential, we enforce 30-day quantity limits from your order history. This is automatic and non-negotiable.",
              },
              {
                icon: "💬",
                title: "Honest communication",
                body: "We tell you exactly where your order is and why. If a prescription isn't approved, the pharmacist explains the reason.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl bg-white p-5 shadow-sm">
                <span className="text-2xl">{item.icon}</span>
                <h3 className="mt-3 font-semibold text-neutral-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">
          The team
        </h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-neutral-600">
          RxCart was built by a small team based in Kathmandu. Our pharmacists are
          registered with the Nepal Pharmacy Council. Our developers have a
          background in healthcare software and take security seriously , your
          medical data is never used for advertising and is never shared with third
          parties.
        </p>
        <p className="mt-4 max-w-2xl leading-relaxed text-neutral-600">
          We're a student project at the moment, built as part of a Security module
          at university. The codebase was designed to demonstrate real-world secure
          pharmacy practices , Argon2 password hashing, encrypted files,
          pharmacist-gated prescriptions , not just get a passing grade. We'd like
          to make it a real service one day.
        </p>
      </section>

      {/* CTA */}
      <section className="border-t border-neutral-100 bg-emerald-50 px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold text-neutral-900">
            Questions about how we work?
          </h2>
          <p className="mt-3 text-neutral-600">
            We're happy to explain any part of the process , prescription review,
            data handling, payment security, or anything else.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/contact"
              className="rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-400"
            >
              Contact us
            </Link>
            <Link
              href="/medicines"
              className="rounded-full border border-neutral-300 px-6 py-2.5 text-sm font-semibold text-neutral-700 hover:border-emerald-500"
            >
              Browse medicines
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}