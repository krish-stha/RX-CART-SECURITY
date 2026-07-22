import Link from "next/link";

const LAST_UPDATED = "21 July 2026";

const sections = [
  {
    id: "information-we-collect",
    title: "Information we collect",
    content: [
      {
        heading: "Account information",
        body: "When you register, we collect your name, email address, and password. Your password is never stored , only a cryptographic hash is kept (we use Argon2id, which is the current security standard for password storage).",
      },
      {
        heading: "Prescription documents",
        body: "When you upload a prescription, we store the file in encrypted form (AES-256-GCM). The original file is never accessible by a URL guess , it can only be viewed through a time-limited signed link. Only the reviewing pharmacist can open the document. Our administrators cannot access prescription files.",
      },
      {
        heading: "Order information",
        body: "We collect the details of your orders including medicines ordered, quantities, delivery address, payment method, and order status history. This is necessary to fulfil your order and is kept for our records.",
      },
      {
        heading: "Payment information",
        body: "We do not store your card numbers or bank details. Payments are processed by eSewa and Khalti. We receive only a transaction reference confirming the payment completed.",
      },
      {
        heading: "Usage data",
        body: "We log security-relevant events (login attempts, failed logins, account lockouts, document views) with timestamps and IP addresses. These logs are retained for 90 days for security and fraud monitoring, then automatically deleted.",
      },
    ],
  },
  {
    id: "how-we-use-it",
    title: "How we use your information",
    content: [
      {
        heading: "To fulfil your orders",
        body: "Your name, address, and order details are used to process and deliver your medicines. Your prescription is used solely to verify that you're entitled to receive the medicines you've ordered.",
      },
      {
        heading: "To keep your account secure",
        body: "We use login history and security event logs to detect suspicious activity such as credential stuffing, session hijacking, or account takeovers. We do not use this data for profiling or advertising.",
      },
      {
        heading: "To communicate with you",
        body: "We send order confirmations, status updates, and responses to your support requests. We do not send marketing emails unless you explicitly opt in.",
      },
      {
        heading: "To comply with pharmacy regulations",
        body: "As an online pharmacy, we are required to keep records of prescription medicines dispensed. This is a legal requirement under Nepal's pharmaceutical regulations.",
      },
    ],
  },
  {
    id: "who-we-share-with",
    title: "Who we share your information with",
    content: [
      {
        heading: "Our pharmacists",
        body: "Licensed pharmacists on our platform can view your prescription documents and the medicines you've requested. They cannot see your password, payment details, or full account history.",
      },
      {
        heading: "Payment processors",
        body: "When you pay by eSewa or Khalti, your payment details go directly to those services. We receive only a confirmation. Their own privacy policies apply to the data they collect.",
      },
      {
        heading: "Nobody else",
        body: "We do not sell your data. We do not share your medical information with advertisers, data brokers, or any third party not essential to delivering your order. If we ever receive a lawful request from authorities for your data, we will notify you unless legally prohibited from doing so.",
      },
    ],
  },
  {
    id: "your-rights",
    title: "Your rights",
    content: [
      {
        heading: "Access",
        body: "You can request a copy of all personal data we hold about you by contacting us at support@rxcart.com. We will respond within 30 days.",
      },
      {
        heading: "Correction",
        body: "If any information we hold is inaccurate, contact us and we will correct it promptly.",
      },
      {
        heading: "Deletion",
        body: "You can request deletion of your account and personal data. We will delete your account information, prescription documents, and non-order data within 14 days. Order records may be retained for a longer period to comply with pharmaceutical regulations.",
      },
      {
        heading: "Portability",
        body: "You can request your data in a structured, machine-readable format. Contact us at support@rxcart.com.",
      },
    ],
  },
  {
    id: "data-security",
    title: "How we protect your data",
    content: [
      {
        heading: "Encryption",
        body: "All prescription files are encrypted at rest using AES-256-GCM before being stored. Communication between your browser and our servers uses HTTPS/TLS.",
      },
      {
        heading: "Access controls",
        body: "Our system enforces strict role-based access. Administrators cannot view prescription documents. Pharmacists can only see prescriptions assigned to their review queue. Signed, time-limited URLs mean a document link expires after 5 minutes.",
      },
      {
        heading: "Passwords",
        body: "Passwords are hashed with Argon2id using parameters recommended by OWASP. We never store or log plaintext passwords.",
      },
      {
        heading: "Breach notification",
        body: "In the event of a data breach affecting your personal data, we will notify you within 72 hours of becoming aware of it.",
      },
    ],
  },
  {
    id: "cookies",
    title: "Cookies",
    content: [
      {
        heading: "Session cookies",
        body: "We use a single httpOnly cookie to manage your login session. This cookie is not accessible to JavaScript and is scoped to the authentication endpoint. It is deleted when you log out.",
      },
      {
        heading: "No tracking cookies",
        body: "We do not use advertising cookies, third-party analytics cookies, or any cookies that track you across other websites. We do not use Google Analytics or Facebook Pixel.",
      },
    ],
  },
  {
    id: "changes",
    title: "Changes to this policy",
    content: [
      {
        heading: "How we notify you",
        body: "If we make material changes to this policy, we will notify you by email at least 14 days before they take effect. The date at the top of this page shows when it was last updated.",
      },
    ],
  },
];

export default function PrivacyPage() {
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
          <p className="mt-4 text-neutral-600">
            Last updated: {LAST_UPDATED}
          </p>
          <p className="mt-3 leading-relaxed text-neutral-600">
            This policy explains what personal data RxCart collects, why we
            collect it, how we protect it, and what rights you have over it. We've
            written it in plain English because you deserve to actually understand
            it.
          </p>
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
                    <a
                      href={`#${s.id}`}
                      className="text-sm text-emerald-600 hover:underline"
                    >
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-xl border border-neutral-200 p-3">
                <p className="text-xs text-neutral-500">
                  Questions about this policy?
                </p>
                <Link
                  href="/contact"
                  className="mt-1 text-xs font-medium text-emerald-600 hover:underline"
                >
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
                  <h2 className="text-xl font-semibold text-neutral-900">
                    {section.title}
                  </h2>
                  <div className="mt-5 space-y-5">
                    {section.content.map((item) => (
                      <div key={item.heading}>
                        <h3 className="text-sm font-semibold text-neutral-800">
                          {item.heading}
                        </h3>
                        <p className="mt-1.5 leading-relaxed text-neutral-600">
                          {item.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              {/* Contact */}
              <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
                <h2 className="font-semibold text-neutral-900">Contact us about privacy</h2>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  For any privacy-related requests or questions , access, deletion,
                  correction, or concerns , contact us at:
                </p>
                <p className="mt-3 text-sm">
                  <strong>Email:</strong>{" "}
                  <a
                    href="mailto:privacy@rxcart.com"
                    className="text-emerald-600 hover:underline"
                  >
                    privacy@rxcart.com
                  </a>
                </p>
                <p className="mt-1 text-sm text-neutral-600">
                  RxCart, Kathmandu, Nepal
                </p>
              </section>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}