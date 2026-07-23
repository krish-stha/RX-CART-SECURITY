

export const PAGE_DEFAULTS = {
  privacy: {
    lastUpdated: "21 July 2026",
    intro:
      "This policy explains what personal data RxCart collects, why we collect it, how we protect it, and what rights you have over it. We've written it in plain English because you deserve to actually understand it.",
    sections: [
      {
        id: "information-we-collect",
        title: "Information we collect",
        items: [
          {
            heading: "Account information",
            body: "When you register, we collect your name, email address, and password. Your password is never stored — only a cryptographic hash is kept (we use Argon2id, which is the current security standard for password storage).",
          },
          {
            heading: "Prescription documents",
            body: "When you upload a prescription, we store the file in encrypted form (AES-256-GCM). The original file is never accessible by a URL guess — it can only be viewed through a time-limited signed link. Only the reviewing pharmacist can open the document. Our administrators cannot access prescription files.",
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
        items: [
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
        items: [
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
        items: [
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
        items: [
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
        items: [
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
        items: [
          {
            heading: "How we notify you",
            body: "If we make material changes to this policy, we will notify you by email at least 14 days before they take effect. The date at the top of this page shows when it was last updated.",
          },
        ],
      },
    ],
  },

  terms: {
    lastUpdated: "21 July 2026",
    intro:
      "Please read these terms before using RxCart. They cover what you can expect from us, what we expect from you, and what happens when things go wrong. We've kept the language plain so they're actually useful.",
    sections: [
      {
        id: "acceptance",
        title: "Acceptance of terms",
        body: "By creating an account or placing an order on RxCart, you agree to these terms. If you do not agree, please do not use the service. We may update these terms from time to time — if we make material changes, we'll notify you by email at least 14 days before they take effect.",
      },
      {
        id: "eligibility",
        title: "Who can use RxCart",
        body: "You must be at least 16 years old to create an account on RxCart. By registering, you confirm that the information you provide is accurate and that you are ordering medicines for yourself or for someone you are legally authorised to act on behalf of (such as a minor or dependent). You may not create an account on behalf of another person without their knowledge.",
      },
      {
        id: "prescriptions",
        title: "Prescription medicines",
        body: "Prescription medicines are controlled for good reason. By uploading a prescription to RxCart, you confirm that: (a) the prescription was issued to you by a licensed medical professional; (b) the document is genuine and has not been altered; (c) you are the person named on the prescription or are legally authorised to obtain these medicines on their behalf. Attempting to obtain prescription medicines without a valid prescription, submitting a fraudulent or altered prescription, or attempting to circumvent our pharmacist review process is a serious offence. We reserve the right to cancel any order we believe involves a fraudulent prescription and to report the matter to the relevant authorities.",
      },
      {
        id: "quantity-limits",
        title: "Quantity limits",
        body: "For controlled and potentially habit-forming medicines, we enforce a 30-day rolling quantity limit based on your order history. These limits are applied automatically and cannot be overridden by any means, including by submitting multiple prescriptions. The limits are set based on standard prescribing guidelines and exist to protect you. If you believe your medical needs genuinely require a higher quantity, this is a matter to raise with your prescribing doctor.",
      },
      {
        id: "ordering",
        title: "Placing orders",
        body: "An order confirmation email or on-screen confirmation does not constitute acceptance of your order. Orders are accepted when the medicine is dispatched. We reserve the right to cancel any order at any time before dispatch — for example, if a medicine goes out of stock, if a prescription is not approved, or if we identify an issue with the order. If we cancel your order, any payment already made will be refunded in full.",
      },
      {
        id: "payments",
        title: "Payment",
        body: "We accept cash on delivery, eSewa, and Khalti. For online payments, your payment details go directly to the payment processor — we receive only a transaction reference confirming the payment succeeded. For cash on delivery, payment is collected at the time of delivery. If you are not available to receive and pay for the delivery, we may not be able to re-attempt it without additional notice.",
      },
      {
        id: "delivery",
        title: "Delivery",
        body: "Delivery is available within our service area. Delivery times are estimates — they are not guarantees. We are not responsible for delays caused by circumstances outside our control, including traffic, strikes, severe weather, or natural disasters. Risk of loss passes to you when the order is delivered. If your order does not arrive within the estimated window, contact us and we will investigate.",
      },
      {
        id: "returns-refunds",
        title: "Returns and refunds",
        body: "Due to the nature of pharmaceutical products, we cannot accept returns of medicines once they have been dispensed — this is for safety reasons and is standard pharmacy practice. However, if your order arrived damaged, was incorrect, or was not delivered at all, you are entitled to a full refund. For paid orders, you have 7 days from the date of payment to request a refund through your account. Refunds are processed back to your original payment method. We cannot refund cash-on-delivery orders via bank transfer — these will be refunded in cash by arrangement.",
      },
      {
        id: "account",
        title: "Your account",
        body: "You are responsible for keeping your login credentials secure. Do not share your password with anyone. If you believe your account has been compromised, contact us immediately at support@rxcart.com and change your password. We offer two-factor authentication and strongly recommend enabling it. We are not liable for losses resulting from someone accessing your account because you shared or did not adequately protect your credentials.",
      },
      {
        id: "prohibited",
        title: "Prohibited conduct",
        body: "You may not use RxCart to: submit false, fraudulent, or altered prescriptions; attempt to obtain medicines for resale or distribution to others; attempt to circumvent quantity limits or security controls; use automated tools, bots, or scripts to interact with the service; impersonate another person; or use the service in any way that violates applicable law. We reserve the right to suspend or permanently close any account found to be engaged in prohibited conduct, without refund.",
      },
      {
        id: "medical-advice",
        title: "Not a substitute for medical advice",
        body: "RxCart is a pharmacy service, not a medical service. Nothing on this platform constitutes medical advice. Our pharmacists verify that your prescription authorises a particular medicine — they do not provide diagnoses, treatment recommendations, or medical opinions. If you have questions about your health or medicines, consult your doctor.",
      },
      {
        id: "liability",
        title: "Limitation of liability",
        body: "To the maximum extent permitted by law, RxCart's liability for any claim arising from your use of the service is limited to the amount you paid for the order giving rise to the claim. We are not liable for indirect, consequential, or incidental losses. Nothing in these terms limits our liability for death, personal injury, or fraud.",
      },
      {
        id: "governing-law",
        title: "Governing law",
        body: "These terms are governed by the laws of Nepal. Any dispute arising from your use of RxCart will be subject to the jurisdiction of the courts of Kathmandu, Nepal.",
      },
      {
        id: "contact",
        title: "Contact",
        body: "For questions about these terms, contact us at support@rxcart.com or by post at: RxCart, Kathmandu, Bagmati Province, Nepal.",
      },
    ],
  },

  about: {
    hero: {
      badge: "About RxCart",
      title: "Pharmacy built around trust, not convenience",
      body: "We started RxCart because getting medicines in Nepal shouldn't mean standing in queues, guessing at dosages, or handing your prescription to someone who barely glances at it. Every order on RxCart is reviewed by a licensed pharmacist — not a checkbox, an actual person.",
    },
    mission: {
      whyTitle: "Why we exist",
      whyParagraphs: [
        "Prescription medicines are prescription medicines for a reason — they can cause serious harm in the wrong hands, wrong doses, or wrong combinations. Most online pharmacies treat the prescription as a speed bump. We treat it as the most important part of the process.",
        "Every prescription uploaded to RxCart is reviewed by a licensed pharmacist before the order moves forward. They check what the doctor authorised, flag anything unusual, and only approve the specific medicines on that document. No shortcuts.",
      ],
      whatTitle: "What we actually do",
      whatParagraphs: [
        "We're an online pharmacy serving Nepal. You can browse and order over-the-counter medicines without any extra steps. For prescription medicines, you upload your prescription, a pharmacist reviews it, and only then does your order go through.",
        "We accept cash on delivery, eSewa, and Khalti. You get a tracking number the moment you place your order and can share a live status link with anyone — no account needed to check it.",
      ],
    },
    values: [
      { icon: "🩺", title: "Licensed pharmacist review", body: "Every prescription is reviewed by a real licensed pharmacist, not an algorithm. They authorise the specific medicines on the document — nothing more." },
      { icon: "🔒", title: "Private by design", body: "Your prescriptions and medical documents are encrypted and stored securely. Only the reviewing pharmacist can see them — not our admins, not anyone else." },
      { icon: "📦", title: "Real-time tracking", body: "You get a tracking link the moment you order. Share it with family, a caregiver, or anyone who needs to know where the delivery is." },
      { icon: "🔄", title: "Fair refund policy", body: "If something goes wrong with your order, you have 7 days to request a refund. We review it promptly and process it back to your original payment method." },
      { icon: "🚫", title: "Controlled medicine limits", body: "For medicines with abuse potential, we enforce 30-day quantity limits from your order history. This is automatic and non-negotiable." },
      { icon: "💬", title: "Honest communication", body: "We tell you exactly where your order is and why. If a prescription isn't approved, the pharmacist explains the reason." },
    ],
    team: {
      title: "The team",
      paragraphs: [
        "RxCart was built by a small team based in Kathmandu. Our pharmacists are registered with the Nepal Pharmacy Council. Our developers have a background in healthcare software and take security seriously — your medical data is never used for advertising and is never shared with third parties.",
        "We're a student project at the moment, built as part of a Security module at university. The codebase was designed to demonstrate real-world secure pharmacy practices — Argon2 password hashing, encrypted files, pharmacist-gated prescriptions — not just get a passing grade. We'd like to make it a real service one day.",
      ],
    },
    cta: {
      title: "Questions about how we work?",
      body: "We're happy to explain any part of the process — prescription review, data handling, payment security, or anything else.",
    },
  },
};