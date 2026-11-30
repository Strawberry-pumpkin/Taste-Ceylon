import Link from "next/link";
import { RasaMark } from "./icons";

// TODO(i18n): strings go through the i18n layer once it exists.

type FooterLink = { href: string; label: string };

const GROUPS: readonly { title: string; links: readonly FooterLink[] }[] = [
  {
    title: "Explore",
    links: [
      { href: "/recipes", label: "Recipes" },
      { href: "/classes", label: "Live classes" },
      { href: "/scan", label: "Scan a dish" },
      { href: "/signup?role=cook", label: "Teach on Rasa" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About Rasa" },
      { href: "/about#contact", label: "Contact" },
      { href: "/about#faq", label: "Help & FAQ" },
      { href: "/staff/login", label: "Staff sign-in" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/legal/privacy", label: "Privacy policy" },
      { href: "/legal/terms", label: "Terms of service" },
      { href: "/legal/refunds", label: "Refunds & cancellations" },
      { href: "/legal/cookies", label: "Cookie policy" },
    ],
  },
];

// TODO(product): sample contact details from the design. Replace with real ones before
// launch, then remove the "Sample contact details" note below.
const CONTACT = {
  email: "hello@rasa.example",
  phone: { display: "+94 11 555 0142", tel: "+94115550142" },
  whatsapp: { display: "+94 77 555 0142", wa: "94775550142" },
  address: "Colombo 03, Sri Lanka",
  hours: "Mon to Sat, 9 am to 6 pm (Sri Lanka time)",
};

// Static on purpose: Cache Components can't prerender `new Date()`. Update yearly.
const COPYRIGHT_YEAR = 2026;

const linkClass =
  "inline-flex min-h-11 items-center text-base text-on-dark-mute transition-colors duration-150 hover:text-on-dark desk:min-h-0";

export function Footer() {
  return (
    <footer className="bg-footer text-on-dark">
      <div className="mx-auto max-w-content px-gutter pb-8 pt-12 desk:px-4 desk:pt-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 desk:grid-cols-[1fr_1fr_1.2fr_1.3fr] desk:gap-x-8 wide:grid-cols-[1.5fr_1fr_1fr_1.2fr_1.4fr]">
          <div className="col-span-2 desk:col-span-4 wide:col-span-1 wide:pr-8">
            <Link href="/" aria-label="Rasa, home" className="inline-flex items-center gap-3 rounded-full">
              <RasaMark className="size-9" />
              <span className="text-h2 text-on-dark">Rasa</span>
            </Link>
            <p className="mt-4 max-w-sm text-base text-on-dark-mute">
              Sri Lankan cooking: recipes, a dish scanner and live classes with Sri Lankan cooks,
              in your language.
            </p>
          </div>

          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title} className="min-w-0">
              <h2 className="text-sm font-semibold text-on-dark">{group.title}</h2>
              <ul className="mt-2 desk:mt-4 desk:space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 min-w-0 desk:col-span-1">
            <h2 className="text-sm font-semibold text-on-dark">Contact</h2>
            <address className="mt-2 not-italic desk:mt-4">
              <ul className="desk:space-y-2">
                <li>
                  <a href={`mailto:${CONTACT.email}`} className={`${linkClass} break-all text-on-dark`}>
                    {CONTACT.email}
                  </a>
                </li>
                <li>
                  <a href={`tel:${CONTACT.phone.tel}`} className={`${linkClass} whitespace-nowrap text-on-dark`}>
                    {CONTACT.phone.display}
                  </a>
                </li>
                <li>
                  <a
                    href={`https://wa.me/${CONTACT.whatsapp.wa}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${linkClass} text-on-dark`}
                  >
                    WhatsApp&nbsp;<span className="whitespace-nowrap">{CONTACT.whatsapp.display}</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
                <li className="py-2 text-base text-on-dark desk:py-0">{CONTACT.address}</li>
                <li className="text-sm text-on-dark-mute">{CONTACT.hours}</li>
              </ul>
            </address>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-footer-line pt-6 text-sm text-on-dark-mute desk:mt-12 desk:flex-row desk:items-center desk:justify-between">
          <p>&copy; {COPYRIGHT_YEAR} Rasa. All rights reserved.</p>
          <p>Prices in US dollars</p>
          <p>Sample contact details</p>
        </div>
      </div>
    </footer>
  );
}
