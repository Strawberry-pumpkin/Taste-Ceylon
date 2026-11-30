// Typed policy content for /legal/[slug] (later from the API or a CMS).
// Sample policies written for the prototype. A qualified lawyer must review them before launch;
// the page shows a notice saying so while `isSample` is true.
// Section ids are stable so other screens (admin cases, sign-up) can deep-link to a section.

import { CONTACT } from "./contact";

/** A run of text, or a link inside a paragraph. Internal links start with "/". */
export type Inline = string | { text: string; href: string };
/** A paragraph: plain text, or text mixed with links. */
export type Rich = string | readonly Inline[];
/** A paragraph or a bulleted list. */
export type Block = Rich | { list: readonly Rich[] };

export type PolicySection = { id: string; heading: string; body: readonly Block[] };

export type Policy = {
  slug: PolicySlug;
  /** Page title. */
  title: string;
  /** Short label for the policy switcher (chips and sidebar). */
  navLabel: string;
  summary: string;
  /** ISO date plus the label shown on the page (kept static for prerendering). */
  updated: { iso: string; label: string };
  isSample: boolean;
  /** Where questions about this policy go. */
  contactEmail: string;
  sections: readonly PolicySection[];
};

export const POLICY_SLUGS = ["privacy", "terms", "refunds", "cookies"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];

const mail = (address: string): Inline => ({ text: address, href: `mailto:${address}` });

const privacy: Policy = {
  slug: "privacy",
  title: "Privacy policy",
  navLabel: "Privacy policy",
  summary: "What we collect, why, and the choices you have.",
  updated: { iso: "2026-11-30", label: "30 November 2026" },
  isSample: true,
  contactEmail: CONTACT.privacyEmail,
  sections: [
    {
      id: "who-we-are",
      heading: "Who we are",
      body: [
        `Rasa is an online platform for learning Sri Lankan cooking through recipes, a dish scanner and paid live classes with Sri Lankan cooks. In this policy "we" and "us" mean the Rasa team, based in ${CONTACT.address}. We decide how your personal data is used, so we are responsible for it.`,
        // TODO(product): add the registered company name and number once the company is set up.
        "This policy covers the Rasa website and apps. It applies to learners, cooks and anyone who visits.",
      ],
    },
    {
      id: "what-we-collect",
      heading: "What we collect",
      body: [
        {
          list: [
            "Account details you give us: name, email, password (stored only as a secure hash), language, and whether you learn or teach. If you sign in with Google or Apple, we receive your name and email from them.",
            "Bookings and payment records: classes booked, number of guests, amounts and refunds. We never see or store your full card number; payments are handled by our payment provider.",
            "Photos you scan with the dish scanner.",
            "Audio, video and messages from live classes you join or teach, including questions you ask and their translations.",
            "For cooks: profile details, the classes and recipes you publish, and the details we need to pay you.",
            "Messages you send to our support team.",
            "Basic device and usage data that keeps the app working and secure, such as device type, app version, approximate location from your IP address, and error logs.",
          ],
        },
      ],
    },
    {
      id: "photos-you-scan",
      heading: "Photos you scan",
      body: [
        "Photos are used only to identify the dish and list its likely ingredients and allergens. They are deleted after 30 days unless you save the result to your account.",
        "If a photo shows a person rather than food, we hide it automatically and do not use it. Please avoid photographing people.",
      ],
    },
    {
      id: "live-classes",
      heading: "Live classes and translation",
      body: [
        "A cook's speech is converted to text and translated so you can read it in your language. Questions you type can be translated for the cook. Your own microphone and camera are off unless you turn them on.",
        "Class recordings are kept for 7 days so you can replay them, then deleted.",
      ],
    },
    {
      id: "how-we-use-it",
      heading: "How we use your data and why",
      body: [
        "We only use your data when the law allows it. For each use, the reason is:",
        {
          list: [
            "To run your account, bookings, classes, payments, scans and translations: because we need to, to provide the service you asked for (our contract with you).",
            "To keep Rasa safe, prevent fraud and review reports: because we have a legitimate interest in protecting you, cooks and the platform.",
            "To keep financial records and answer lawful requests: because the law requires it.",
            "To send product news and offers, and to use analytics cookies: only with your consent, which you can withdraw at any time.",
          ],
        },
        "Automated checks may hold a message, photo or payment for review, but a person always makes the final decision about your account.",
      ],
    },
    {
      id: "sharing",
      heading: "Who we share it with",
      body: [
        {
          list: [
            "Cooks see your first name, number of guests and caption language for classes you book, and the questions you ask in class.",
            "Learners see a cook's public profile, classes and reviews.",
            "Service providers who help us run Rasa: payments, hosting, video, speech recognition and translation, email and support. They work under contracts that only let them use your data to provide their service to us.",
            "Authorities, when the law requires it, or to protect someone's safety.",
            "A buyer or successor, if Rasa is ever sold or merged; they must keep protecting your data under this policy.",
          ],
        },
        // TODO(product): list the named service providers once vendors are chosen.
        "We do not sell your personal data, and we do not share it for advertising.",
      ],
    },
    {
      id: "international-transfers",
      heading: "Data sent outside Sri Lanka",
      body: [
        "Some of our service providers store or process data outside Sri Lanka. When they do, we use safeguards the law recognises, such as standard contractual clauses for data from the EU and UK, so your data keeps the same level of protection.",
      ],
    },
    {
      id: "retention",
      heading: "How long we keep it",
      body: [
        {
          list: [
            "Scanned photos: 30 days, unless you save the result.",
            "Live class recordings: 7 days.",
            "Account details: while your account is open. When you delete it, we remove your personal data, except what we must keep by law.",
            // TODO(product): confirm how long payment and booking records are kept (legal/tax requirement).
            "Payment and booking records: for as long as tax and accounting law requires.",
            // TODO(product): confirm retention for support messages and moderation records.
            "Support messages and safety reports: as long as needed to resolve them and any appeal.",
          ],
        },
      ],
    },
    {
      id: "your-rights",
      heading: "Your rights",
      body: [
        "You can:",
        {
          list: [
            "see the personal data we hold about you and get a copy of it",
            "correct data that is wrong or incomplete",
            "download your data in a common format to take elsewhere",
            "delete your account and data",
            "object to, or ask us to limit, some uses of your data",
            "withdraw consent you gave, such as for analytics or marketing",
          ],
        },
        [
          "Most of this you can do yourself from Profile. Otherwise write to ",
          mail(CONTACT.privacyEmail),
          ". We may ask you to confirm your identity first, and we reply within the time the law gives us.",
        ],
        "We aim to follow Sri Lanka's Personal Data Protection Act No. 9 of 2022 and, for visitors from the EU and UK, the GDPR.",
      ],
    },
    {
      id: "children",
      heading: "Children",
      body: [
        "You must be 16 or older to create a Rasa account. We do not knowingly collect data from children under 16; if we learn that we have, we delete it.",
      ],
    },
    {
      id: "cookies",
      heading: "Cookies",
      body: [
        [
          "We use cookies and similar storage to keep you signed in and remember your choices. Analytics cookies are used only with your permission. See our ",
          { text: "Cookie policy", href: "/legal/cookies" },
          ".",
        ],
      ],
    },
    {
      id: "security",
      heading: "Keeping it safe",
      body: [
        "Data is encrypted in transit and at rest. Only team members who need it to run the service can access it, and staff see the minimum data needed for a task, never card numbers. If a breach puts your data at risk, we will tell you and the regulator as the law requires.",
      ],
    },
    {
      id: "changes",
      heading: "Changes to this policy",
      body: [
        "If we change this policy in a way that matters, we will tell you in the app before the change takes effect. The date at the top shows when it last changed.",
      ],
    },
    {
      id: "complaints",
      heading: "Questions and complaints",
      body: [
        [
          "Write to ",
          mail(CONTACT.privacyEmail),
          " and a person will reply. If you are not happy with our answer, you can complain to the Data Protection Authority of Sri Lanka or, in the EU or UK, to your local data protection authority.",
        ],
      ],
    },
  ],
};

const terms: Policy = {
  slug: "terms",
  title: "Terms of service",
  navLabel: "Terms of service",
  summary: "The rules for using Rasa, booking classes and teaching on it.",
  updated: { iso: "2026-11-30", label: "30 November 2026" },
  isSample: true,
  contactEmail: CONTACT.email,
  sections: [
    {
      id: "about",
      heading: "About these terms",
      body: [
        [
          'These terms are an agreement between you and Rasa ("we", "us"). By creating an account or booking a class, you accept them. Our ',
          { text: "Privacy policy", href: "/legal/privacy" },
          " explains how we use your data, and our ",
          { text: "Refund and cancellation policy", href: "/legal/refunds" },
          " forms part of these terms.",
        ],
      ],
    },
    {
      id: "using-rasa",
      heading: "Using Rasa",
      body: [
        "You must be 16 or older to create an account, and 18 or older to book or teach a paid class. Give accurate details, keep your login private, and do not share your account. You are responsible for activity on your account; tell us straight away if you think someone else has used it.",
      ],
    },
    {
      id: "marketplace",
      heading: "Learners and cooks",
      body: [
        // TODO(product): confirm with a lawyer that cooks are independent, not employees or agents of Rasa.
        "Rasa is a marketplace. Live classes are taught by independent cooks, who are responsible for their class content. We run the platform, take payment on the cook's behalf, and step in when something goes wrong.",
      ],
    },
    {
      id: "bookings",
      heading: "Bookings and payment",
      body: [
        "Class prices are shown in US dollars per person, plus a 5% service fee shown before you pay. Your bank may add its own currency charges. Your booking is confirmed once payment succeeds and you receive a confirmation.",
        "Class times are shown in your own time zone. Please check the time, your connection and the ingredients list before the class starts.",
      ],
    },
    {
      id: "cancellations",
      heading: "Cancellations and refunds",
      body: [
        [
          "You can cancel free of charge 24 hours or more before a class starts. Other cancellations, cook cancellations and technical problems follow our ",
          { text: "Refund and cancellation policy", href: "/legal/refunds" },
          ".",
        ],
      ],
    },
    {
      id: "live-class",
      heading: "In a live class",
      body: [
        "Be respectful to cooks and other learners. Do not record, rebroadcast or sell classes. We may remove anyone who disrupts a class, without a refund.",
      ],
    },
    {
      id: "for-cooks",
      heading: "For cooks",
      body: [
        "Cooks keep 85% of the class price. They must describe classes accurately, list ingredients and allergens, start on time, and follow local food-safety rules.",
        // TODO(product): set the payout schedule and method for cooks.
        "We pay cooks after each class has taken place, minus any refunds owed to learners for that class.",
        "Cooks must not take bookings or payment for Rasa learners outside Rasa.",
      ],
    },
    {
      id: "your-content",
      heading: "Your content",
      body: [
        "You keep ownership of what you create on Rasa: recipes and classes you publish, reviews, questions and photos. You give Rasa a non-exclusive, worldwide licence to host, show, translate and promote that content on Rasa while it is on the platform. You must have the right to share anything you upload.",
      ],
    },
    {
      id: "our-content",
      heading: "Our content",
      body: [
        "The Rasa name, logo, app and our own recipes and photos belong to us or our licensors. You may use them for your own cooking at home, but not copy, sell or republish them without our permission.",
      ],
    },
    {
      id: "acceptable-use",
      heading: "What is not allowed",
      body: [
        {
          list: [
            "harassing, threatening or abusing anyone, or posting hateful or sexual content",
            "moving bookings or payments off Rasa, or sharing contact details to do so",
            "fraud, including using cards that are not yours",
            "uploading photos of people to the dish scanner, or content you have no right to share",
            "copying the service, scraping it, or trying to break its security",
          ],
        },
      ],
    },
    {
      id: "ai-features",
      heading: "AI features",
      body: [
        "Dish recognition and live translation are automated and can be wrong. Always check ingredients and allergens yourself, especially if you have a food allergy.",
      ],
    },
    {
      id: "safety",
      heading: "Cooking safely",
      body: [
        "Cooking involves heat, sharp knives and allergens. Follow instructions with care, supervise anyone younger cooking with you, and check every ingredient against your own dietary needs.",
      ],
    },
    {
      id: "liability",
      heading: "Liability",
      body: [
        "To the extent the law allows, Rasa is not liable for indirect losses, and our total liability is limited to the amount you paid for the class concerned. Nothing in these terms limits liability that cannot be limited by law, such as for death or personal injury caused by negligence, or for fraud.",
      ],
    },
    {
      id: "suspension",
      heading: "Suspending or closing an account",
      body: [
        "If you break these terms, we may hold content, end your access to a class, or suspend or close your account. Automated checks can only hold content; a person makes the decision, tells you why, and you can appeal by replying to that notice.",
        "You can close your account at any time from Profile. Bookings you have already paid for follow the refund policy.",
      ],
    },
    {
      id: "changes",
      heading: "Changes to these terms",
      body: [
        "We may update these terms as Rasa grows. If a change matters, we will tell you in the app before it takes effect. If you keep using Rasa after that, the new terms apply; if you do not agree, you can close your account.",
      ],
    },
    {
      id: "governing-law",
      heading: "Governing law and disputes",
      body: [
        [
          "Please talk to us first at ",
          mail(CONTACT.email),
          "; most problems can be fixed quickly. These terms are governed by the laws of Sri Lanka, and the courts of Sri Lanka can hear disputes. If you live elsewhere, you keep any consumer rights your local law gives you, including the right to bring a claim where you live.",
        ],
      ],
    },
  ],
};

const refunds: Policy = {
  slug: "refunds",
  title: "Refund and cancellation policy",
  navLabel: "Refunds & cancellations",
  summary: "What happens if you, or a cook, can't make it.",
  updated: { iso: "2026-11-28", label: "28 November 2026" },
  isSample: true,
  contactEmail: CONTACT.email,
  sections: [
    {
      id: "if-you-cancel",
      heading: "If you cancel",
      body: [
        "Cancel 24 hours or more before a class starts for a full refund of the class price and service fee. Inside 24 hours we can't refund, but you can move your seat to another date of the same class once.",
      ],
    },
    {
      id: "if-the-cook-cancels",
      heading: "If the cook cancels",
      body: [
        "You get a full refund, including the service fee, within 5 to 10 working days, or you can choose another date instead.",
      ],
    },
    {
      id: "technical-problems",
      heading: "Technical problems",
      body: [
        "If a class can't go ahead because of a problem on our side or the cook's, we refund you in full or rebook you, whichever you prefer.",
      ],
    },
    {
      id: "missed-classes",
      heading: "Missed classes",
      body: [
        "If you miss a class without cancelling, you can still watch the recording for 7 days, but the booking isn't refundable.",
      ],
    },
    {
      id: "how-to-ask",
      heading: "How to ask",
      body: [
        [
          "Open the booking in My classes and tap Cancel or Get help, or write to ",
          mail(CONTACT.email),
          " with your booking date and the email you booked with.",
        ],
      ],
    },
  ],
};

const cookies: Policy = {
  slug: "cookies",
  title: "Cookie policy",
  navLabel: "Cookie policy",
  summary: "The small files and local storage Rasa uses.",
  updated: { iso: "2026-11-28", label: "28 November 2026" },
  isSample: true,
  contactEmail: CONTACT.privacyEmail,
  sections: [
    {
      id: "essential",
      heading: "Essential",
      body: [
        "These keep you signed in, remember your booking while you pay, and protect against fraud. They can't be switched off.",
      ],
    },
    {
      id: "preferences",
      heading: "Preferences",
      body: [
        "These remember choices such as your caption language and saved recipes, so you don't have to set them again.",
      ],
    },
    {
      id: "analytics",
      heading: "Analytics",
      body: [
        "Only with your permission, these help us understand which features are used so we can improve them. You can change your choice at any time in Profile.",
      ],
    },
    {
      id: "managing-cookies",
      heading: "Managing cookies",
      body: [
        "You can also clear or block cookies in your browser settings. Blocking essential cookies may stop parts of Rasa from working.",
      ],
    },
  ],
};

export const POLICIES: Readonly<Record<PolicySlug, Policy>> = { privacy, terms, refunds, cookies };

export function getPolicy(slug: string): Policy | undefined {
  return (POLICY_SLUGS as readonly string[]).includes(slug)
    ? POLICIES[slug as PolicySlug]
    : undefined;
}
