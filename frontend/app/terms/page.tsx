import Link from "next/link";

const LAST_UPDATED = "21 July 2026";

const sections = [
  {
    id: "acceptance",
    title: "Acceptance of terms",
    body: `By creating an account or placing an order on RxCart, you agree to these terms. If you do not agree, please do not use the service. We may update these terms from time to time if we make material changes, we'll notify you by email at least 14 days before they take effect.`,
  },
  {
    id: "eligibility",
    title: "Who can use RxCart",
    body: `You must be at least 16 years old to create an account on RxCart. By registering, you confirm that the information you provide is accurate and that you are ordering medicines for yourself or for someone you are legally authorised to act on behalf of (such as a minor or dependent). You may not create an account on behalf of another person without their knowledge.`,
  },
  {
    id: "prescriptions",
    title: "Prescription medicines",
    body: `Prescription medicines are controlled for good reason. By uploading a prescription to RxCart, you confirm that: (a) the prescription was issued to you by a licensed medical professional; (b) the document is genuine and has not been altered; (c) you are the person named on the prescription or are legally authorised to obtain these medicines on their behalf. Attempting to obtain prescription medicines without a valid prescription, submitting a fraudulent or altered prescription, or attempting to circumvent our pharmacist review process is a serious offence. We reserve the right to cancel any order we believe involves a fraudulent prescription and to report the matter to the relevant authorities.`,
  },
  {
    id: "quantity-limits",
    title: "Quantity limits",
    body: `For controlled and potentially habit-forming medicines, we enforce a 30-day rolling quantity limit based on your order history. These limits are applied automatically and cannot be overridden by any means, including by submitting multiple prescriptions. The limits are set based on standard prescribing guidelines and exist to protect you. If you believe your medical needs genuinely require a higher quantity, this is a matter to raise with your prescribing doctor.`,
  },
  {
    id: "ordering",
    title: "Placing orders",
    body: `An order confirmation email or on-screen confirmation does not constitute acceptance of your order. Orders are accepted when the medicine is dispatched. We reserve the right to cancel any order at any time before dispatch  for example, if a medicine goes out of stock, if a prescription is not approved, or if we identify an issue with the order. If we cancel your order, any payment already made will be refunded in full.`,
  },
  {
    id: "payments",
    title: "Payment",
    body: `We accept cash on delivery, eSewa, and Khalti. For online payments, your payment details go directly to the payment processor  we receive only a transaction reference confirming the payment succeeded. For cash on delivery, payment is collected at the time of delivery. If you are not available to receive and pay for the delivery, we may not be able to re-attempt it without additional notice.`,
  },
  {
    id: "delivery",
    title: "Delivery",
    body: `Delivery is available within our service area. Delivery times are estimates they are not guarantees. We are not responsible for delays caused by circumstances outside our control, including traffic, strikes, severe weather, or natural disasters. Risk of loss passes to you when the order is delivered. If your order does not arrive within the estimated window, contact us and we will investigate.`,
  },
  {
    id: "returns-refunds",
    title: "Returns and refunds",
    body: `Due to the nature of pharmaceutical products, we cannot accept returns of medicines once they have been dispensed  this is for safety reasons and is standard pharmacy practice. However, if your order arrived damaged, was incorrect, or was not delivered at all, you are entitled to a full refund. For paid orders, you have 7 days from the date of payment to request a refund through your account. Refunds are processed back to your original payment method. We cannot refund cash-on-delivery orders via bank transfer these will be refunded in cash by arrangement.`,
  },
  {
    id: "account",
    title: "Your account",
    body: `You are responsible for keeping your login credentials secure. Do not share your password with anyone. If you believe your account has been compromised, contact us immediately at support@rxcart.com and change your password. We offer two-factor authentication and strongly recommend enabling it. We are not liable for losses resulting from someone accessing your account because you shared or did not adequately protect your credentials.`,
  },
  {
    id: "prohibited",
    title: "Prohibited conduct",
    body: `You may not use RxCart to: submit false, fraudulent, or altered prescriptions; attempt to obtain medicines for resale or distribution to others; attempt to circumvent quantity limits or security controls; use automated tools, bots, or scripts to interact with the service; impersonate another person; or use the service in any way that violates applicable law. We reserve the right to suspend or permanently close any account found to be engaged in prohibited conduct, without refund.`,
  },
  {
    id: "medical-advice",
    title: "Not a substitute for medical advice",
    body: `RxCart is a pharmacy service, not a medical service. Nothing on this platform constitutes medical advice. Our pharmacists verify that your prescription authorises a particular medicine  they do not provide diagnoses, treatment recommendations, or medical opinions. If you have questions about your health or medicines, consult your doctor.`,
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: `To the maximum extent permitted by law, RxCart's liability for any claim arising from your use of the service is limited to the amount you paid for the order giving rise to the claim. We are not liable for indirect, consequential, or incidental losses. Nothing in these terms limits our liability for death, personal injury, or fraud.`,
  },
  {
    id: "governing-law",
    title: "Governing law",
    body: `These terms are governed by the laws of Nepal. Any dispute arising from your use of RxCart will be subject to the jurisdiction of the courts of Kathmandu, Nepal.`,
  },
  {
    id: "contact",
    title: "Contact",
    body: `For questions about these terms, contact us at support@rxcart.com or by post at: RxCart, Kathmandu, Bagmati Province, Nepal.`,
  },
];

export default function TermsPage() {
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
          <p className="mt-4 text-neutral-600">Last updated: {LAST_UPDATED}</p>
          <p className="mt-3 leading-relaxed text-neutral-600">
            Please read these terms before using RxCart. They cover what you can
            expect from us, what we expect from you, and what happens when things
            go wrong. We've kept the language plain so they're actually useful.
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
                  Also see our
                </p>
                <Link
                  href="/privacy"
                  className="mt-1 block text-xs font-medium text-emerald-600 hover:underline"
                >
                  Privacy Policy →
                </Link>
              </div>
            </div>
          </aside>

          {/* Content */}
          <main className="sm:col-span-3">
            <div className="space-y-10">
              {sections.map((section, idx) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="border-b border-neutral-100 pb-10 last:border-0"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                      {idx + 1}
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-neutral-900">
                        {section.title}
                      </h2>
                      <p className="mt-2 leading-relaxed text-neutral-600">
                        {section.body}
                      </p>
                    </div>
                  </div>
                </section>
              ))}

              {/* Footer note */}
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
                <p className="text-sm font-medium text-neutral-900">
                  Questions about these terms?
                </p>
                <p className="mt-1 text-sm text-neutral-600">
                  If anything here is unclear or you'd like clarification, please{" "}
                  <Link
                    href="/contact"
                    className="text-emerald-600 hover:underline"
                  >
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