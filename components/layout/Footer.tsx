import Link from "next/link";
import { CONTACT } from "@/content/contact";
import { fill } from "@/lib/i18n/format";
import type { Messages } from "@/lib/i18n/messages";
import { getMessages } from "@/lib/i18n/server";
import { RasaMark } from "./icons";

type FooterKey = keyof Messages["footer"];
type FooterLink = { href: string; label: FooterKey };

const GROUPS: readonly { title: FooterKey; links: readonly FooterLink[] }[] = [
  {
    title: "explore",
    links: [
      { href: "/recipes", label: "recipes" },
      { href: "/classes", label: "liveClasses" },
      { href: "/scan", label: "scanADish" },
      { href: "/signup?role=cook", label: "teachOnRasa" },
    ],
  },
  {
    title: "company",
    links: [
      { href: "/about", label: "aboutRasa" },
      { href: "/about#contact", label: "contact" },
      { href: "/about#faq", label: "helpFaq" },
      { href: "/staff/login", label: "staffSignIn" },
    ],
  },
  {
    title: "legal",
    links: [
      { href: "/legal/privacy", label: "privacy" },
      { href: "/legal/terms", label: "terms" },
      { href: "/legal/refunds", label: "refunds" },
      { href: "/legal/cookies", label: "cookies" },
    ],
  },
];

// Static on purpose: Cache Components can't prerender `new Date()`. Update yearly.
const COPYRIGHT_YEAR = 2026;

const linkClass =
  "inline-flex min-h-11 items-center text-base text-on-dark-mute transition-colors duration-150 hover:text-on-dark desk:min-h-0";

export async function Footer() {
  const all = await getMessages();
  const t = all.footer;
  return (
    <footer className="bg-footer text-on-dark">
      <div className="mx-auto max-w-content px-gutter pb-8 pt-12 desk:px-4 desk:pt-14">
        <div data-reveal-group className="grid grid-cols-2 gap-x-6 gap-y-10 desk:grid-cols-[1fr_1fr_1.2fr_1.3fr] desk:gap-x-8 wide:grid-cols-[1.5fr_1fr_1fr_1.2fr_1.4fr]">
          <div className="col-span-2 desk:col-span-4 wide:col-span-1 wide:pe-8">
            <Link href="/" aria-label={all.common.homeLabel} className="inline-flex items-center gap-3 rounded-full">
              <RasaMark className="size-9" />
              <span className="text-h2 text-on-dark">Rasa</span>
            </Link>
            <p className="mt-4 max-w-sm text-base text-on-dark-mute">
              {t.tagline}
            </p>
          </div>

          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={t[group.title]} className="min-w-0">
              <h2 className="text-sm font-semibold text-on-dark">{t[group.title]}</h2>
              <ul className="mt-2 desk:mt-4 desk:space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {t[link.label]}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 min-w-0 desk:col-span-1">
            <h2 className="text-sm font-semibold text-on-dark">{t.contact}</h2>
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
                    <span className="sr-only"> {all.common.opensInNewTab}</span>
                  </a>
                </li>
                <li className="py-2 text-base text-on-dark desk:py-0">{t.address}</li>
                <li className="text-sm text-on-dark-mute">{t.hours}</li>
              </ul>
            </address>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-footer-line pt-6 text-sm text-on-dark-mute desk:mt-12 desk:flex-row desk:items-center desk:justify-between">
          <p>{fill(t.rights, { year: COPYRIGHT_YEAR })}</p>
          <p>{t.pricesInUsd}</p>
          <p>{t.sampleContact}</p>
        </div>
      </div>
    </footer>
  );
}
