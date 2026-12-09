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
import { useMessages, useUiLanguage } from "@/lib/i18n/client";
import { UI_LANGUAGES, isUiLang } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/format";
import { rich } from "@/lib/i18n/rich";

const LEGAL = [
  { href: "/legal/privacy", label: "privacy" },
  { href: "/legal/terms", label: "terms" },
  { href: "/legal/refunds", label: "refunds" },
  { href: "/legal/cookies", label: "cookies" },
] as const;

const ROUND_BUTTON =
  "glass-dark inline-flex size-11 shrink-0 items-center justify-center rounded-full border text-on-dark";

type Open = "menu" | "language" | "install" | null;

type HomeMenuProps = {
  /** Where "Log in" goes; null when signed in (then the menu shows "Sign out"). */
  logInHref: string | null;
};

/**
 * Phone Home hero: globe (interface-language sheet) and menu (menu sheet) buttons. Captions
 * have their own language setting, on the Live screen.
 */
export function HomeMenu({ logInHref }: HomeMenuProps) {
  const messages = useMessages();
  const t = messages.homeMenu;
  const [open, setOpen] = useState<Open>(null);
  const [language, setLanguage] = useUiLanguage();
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
        aria-label={fill(messages.language.current, { name: language.name })}
        onClick={() => openFrom(globeRef.current, "language")}
        className={ROUND_BUTTON}
      >
        <GlobeIcon className="size-6" />
      </button>
      <button
        ref={menuRef}
        type="button"
        aria-haspopup="dialog"
        aria-label={t.menu}
        onClick={() => openFrom(menuRef.current, "menu")}
        className={ROUND_BUTTON}
      >
        <MenuIcon className="size-6" />
      </button>

      <Sheet open={open === "menu"} onClose={close} title={t.menu}>
        <RowList>
          <Row href="/about" icon={<SparkleIcon />} title={t.aboutTitle} onNavigate={close}>
            {t.aboutBody}
          </Row>
          <Row
            href="/signup?role=cook"
            icon={<ChefHatIcon />}
            title={t.teachTitle}
            onNavigate={close}
          >
            {t.teachBody}
          </Row>
          {/* TODO(product): no help/FAQ section exists yet; #help is a placeholder anchor on About. */}
          <Row href="/about#help" icon={<SendIcon />} title={t.helpTitle} onNavigate={close}>
            {t.helpBody}
          </Row>
          <Row icon={<GlobeIcon />} title={messages.language.title} onClick={() => setOpen("language")}>
            <span lang={language.code} dir={language.dir} className={language.font}>
              {language.name}
            </span>
          </Row>
          <Row href="/profile" icon={<UserIcon />} title={t.profileTitle} onNavigate={close}>
            {t.profileBody}
          </Row>
          {/* Hidden once installed, and in browsers that can't install. */}
          {installMode ? (
            <Row
              icon={<DownloadIcon />}
              title={t.installTitle}
              onClick={() => {
                if (installMode === "ios") {
                  setOpen("install");
                } else {
                  close();
                  void promptInstall();
                }
              }}
            >
              {t.installBody}
            </Row>
          ) : null}
        </RowList>

        <h3 className="mt-6 mb-2 px-1 text-cap font-semibold tracking-wider text-mute uppercase">
          {t.legal}
        </h3>
        <RowList>
          {LEGAL.map((item) => (
            <Row
              key={item.href}
              href={item.href}
              icon={<LockIcon />}
              title={messages.footer[item.label]}
              onNavigate={close}
            />
          ))}
        </RowList>

        <div className="mt-4">
          <RowList>
            {logInHref ? (
              <Row href={logInHref} icon={<UserIcon />} title={messages.common.logIn} onNavigate={close} />
            ) : (
              // TODO: Auth has no signOut() yet. This only goes to the login page.
              <Row href="/login" icon={<ChevronLeftIcon className="rtl:-scale-x-100" />} title={messages.common.signOut} onNavigate={close} />
            )}
          </RowList>
        </div>
      </Sheet>

      {/* iPhone/iPad have no install prompt API: walk people through Safari's Share menu. */}
      <Sheet open={open === "install"} onClose={close} title={t.installSheetTitle}>
        <ol className="divide-y divide-line overflow-hidden rounded-r2 border border-line bg-card shadow-card">
          {[t.installStep1, t.installStep2, t.installStep3].map((template) =>
            rich(template, {
              share: <ShareIcon className="inline size-5 align-text-bottom" />,
              b: (c) => <strong className="font-semibold">{c}</strong>,
            }),
          ).map((step, index) => (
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
          {t.installAfter}
        </p>
      </Sheet>

      <Sheet open={open === "language"} onClose={close} title={messages.language.title}>
        <RowList>
          {UI_LANGUAGES.map((lang) => {
            const selected = lang.code === language.code;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    close();
                    if (!selected && isUiLang(lang.code)) setLanguage(lang.code); // reloads
                  }}
                  className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-start text-base text-ink transition-colors duration-150 hover:bg-chip active:bg-chip"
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
  "flex min-h-14 w-full items-center gap-4 px-4 py-3 text-start text-ink transition-colors duration-150 hover:bg-chip active:bg-chip";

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
      <ChevronRightIcon className="size-5 shrink-0 rtl:-scale-x-100" />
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
