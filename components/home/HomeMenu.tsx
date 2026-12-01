"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CheckIcon,
  ChefHatIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  GlobeIcon,
  LockIcon,
  MenuIcon,
  SendIcon,
  ShareIcon,
  SparkleIcon,
  UserIcon,
} from "@/components/layout/icons";
import { Sheet } from "@/components/ui/Sheet";
import { promptInstall, useInstallMode } from "@/lib/install-prompt";
import { LANGUAGES, useLanguage } from "@/lib/use-language";

// TODO(i18n): strings go through the i18n layer once it exists.

const LEGAL = [
  { href: "/legal/privacy", label: "Privacy policy" },
  { href: "/legal/terms", label: "Terms of service" },
  { href: "/legal/refunds", label: "Refunds & cancellations" },
  { href: "/legal/cookies", label: "Cookie policy" },
];

const ROUND_BUTTON =
  "glass-dark inline-flex size-11 shrink-0 items-center justify-center rounded-full border text-on-dark";

type Open = "menu" | "language" | "install" | null;

type HomeMenuProps = {
  /** Where "Log in" goes; null when signed in (then the menu shows "Sign out"). */
  logInHref: string | null;
};

/** Phone Home hero: globe (language sheet) and menu (menu sheet) buttons. */
export function HomeMenu({ logInHref }: HomeMenuProps) {
  const [open, setOpen] = useState<Open>(null);
  const [language, setLanguage] = useLanguage();
  const installMode = useInstallMode();
  const globeRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  /** Which hero button gets focus back once every sheet is closed. */
  const returnTo = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open === null && returnTo.current) {
      returnTo.current.focus();
      returnTo.current = null;
    }
  }, [open]);

  function openFrom(button: HTMLButtonElement | null, sheet: Open) {
    returnTo.current = button;
    setOpen(sheet);
  }

  const close = () => setOpen(null);

  return (
    <div className="flex shrink-0 items-center gap-3">
      <button
        ref={globeRef}
        type="button"
        aria-haspopup="dialog"
        aria-label={`Language: ${language.name}`}
        onClick={() => openFrom(globeRef.current, "language")}
        className={ROUND_BUTTON}
      >
        <GlobeIcon className="size-6" />
      </button>
      <button
        ref={menuRef}
        type="button"
        aria-haspopup="dialog"
        aria-label="Menu"
        onClick={() => openFrom(menuRef.current, "menu")}
        className={ROUND_BUTTON}
      >
        <MenuIcon className="size-6" />
      </button>

      <Sheet open={open === "menu"} onClose={close} title="Menu">
        <RowList>
          <Row href="/about" icon={<SparkleIcon />} title="About Rasa" onNavigate={close}>
            Our story and how classes work
          </Row>
          <Row
            href="/signup?role=cook"
            icon={<ChefHatIcon />}
            title="Teach on Rasa"
            onNavigate={close}
          >
            Run paid classes in your own language
          </Row>
          {/* TODO(product): no help/FAQ section exists yet; #help is a placeholder anchor on About. */}
          <Row href="/about#help" icon={<SendIcon />} title="Help and contact" onNavigate={close}>
            FAQ, email, phone and WhatsApp
          </Row>
          <Row icon={<GlobeIcon />} title="Caption language" onClick={() => setOpen("language")}>
            <span lang={language.code} dir={language.dir} className={language.font}>
              {language.name}
            </span>
          </Row>
          <Row href="/profile" icon={<UserIcon />} title="Your profile" onNavigate={close}>
            Classes, saved recipes, settings
          </Row>
          {/* Hidden once installed, and in browsers that can't install. */}
          {installMode ? (
            <Row
              icon={<DownloadIcon />}
              title="Install the app"
              onClick={() => {
                if (installMode === "ios") {
                  setOpen("install");
                } else {
                  close();
                  void promptInstall();
                }
              }}
            >
              Add Rasa to your home screen
            </Row>
          ) : null}
        </RowList>

        <h3 className="mt-6 mb-2 px-1 text-cap font-semibold tracking-wider text-mute uppercase">
          Legal
        </h3>
        <RowList>
          {LEGAL.map((item) => (
            <Row
              key={item.href}
              href={item.href}
              icon={<LockIcon />}
              title={item.label}
              onNavigate={close}
            />
          ))}
        </RowList>

        <div className="mt-4">
          <RowList>
            {logInHref ? (
              <Row href={logInHref} icon={<UserIcon />} title="Log in" onNavigate={close} />
            ) : (
              // TODO: Auth has no signOut() yet. This only goes to the login page.
              <Row href="/login" icon={<ChevronLeftIcon />} title="Sign out" onNavigate={close} />
            )}
          </RowList>
        </div>
      </Sheet>

      {/* iPhone/iPad have no install prompt API: walk people through Safari's Share menu. */}
      <Sheet open={open === "install"} onClose={close} title="Install Rasa">
        <ol className="divide-y divide-line overflow-hidden rounded-r2 border border-line bg-card shadow-card">
          {[
            <>
              Tap <ShareIcon className="inline size-5 align-text-bottom" /> Share
              in the browser toolbar
            </>,
            <>
              Choose <strong className="font-semibold">Add to Home Screen</strong>. You may need to
              tap <strong className="font-semibold">View more</strong> first.
            </>,
            <>
              Keep <strong className="font-semibold">Open as Web App</strong> on, then tap{" "}
              <strong className="font-semibold">Add</strong>
            </>,
          ].map((step, index) => (
            <li key={index} className="flex items-start gap-4 px-4 py-3 text-base text-ink">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-chip text-sm font-semibold tabular-nums"
              >
                {index + 1}
              </span>
              <span className="min-w-0 pt-1">{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 px-1 text-sm text-mute">
          Rasa then opens full screen from your home screen, and pages you&rsquo;ve visited work
          offline.
        </p>
      </Sheet>

      <Sheet open={open === "language"} onClose={close} title="Language">
        <RowList>
          {LANGUAGES.map((lang) => {
            const selected = lang.code === language.code;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setLanguage(lang.code);
                    close();
                  }}
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left text-base text-ink transition-colors duration-150 hover:bg-chip active:bg-chip"
                >
                  <span
                    lang={lang.code}
                    dir={lang.dir}
                    className={`${lang.font ?? ""} ${selected ? "font-semibold" : ""}`}
                  >
                    {lang.name}
                  </span>
                  {selected ? <CheckIcon className="size-5 shrink-0 text-leaf" /> : null}
                </button>
              </li>
            );
          })}
        </RowList>
      </Sheet>
    </div>
  );
}

function RowList({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-r2 border border-line bg-card shadow-card">
      {children}
    </ul>
  );
}

type RowProps = {
  icon: ReactNode;
  title: string;
  /** Secondary line under the title. */
  children?: ReactNode;
} & (
  | { href: string; onNavigate: () => void; onClick?: never }
  | { href?: never; onNavigate?: never; onClick: () => void }
);

const ROW =
  "flex min-h-14 w-full items-center gap-4 px-4 py-3 text-left text-ink transition-colors duration-150 hover:bg-chip active:bg-chip";

function Row({ icon, title, children, href, onNavigate, onClick }: RowProps) {
  const body = (
    <>
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center [&>svg]:size-6"
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-h2 font-semibold">{title}</span>
        {children ? <span className="mt-0.5 block text-sm text-mute">{children}</span> : null}
      </span>
      <ChevronRightIcon className="size-5 shrink-0" />
    </>
  );

  return (
    <li>
      {href ? (
        <Link href={href} onClick={onNavigate} className={ROW}>
          {body}
        </Link>
      ) : (
        <button type="button" aria-haspopup="dialog" onClick={onClick} className={ROW}>
          {body}
        </button>
      )}
    </li>
  );
}
