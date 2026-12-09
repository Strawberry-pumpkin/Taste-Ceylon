import Link from "next/link";
import { CONTACT } from "@/content/contact";
import { RasaMark } from "@/components/layout/icons";
import { getMessages } from "@/lib/i18n/server";

type SuspendedNoticeProps = {
  reason: string | null | undefined;
  userEmail?: string;
};

/**
 * Full-screen suspended notice (PDF p.10): shows the reason and an Appeal button
 * (emails support). Nothing else loads when profiles.status = 'suspended'.
 */
export async function SuspendedNotice({ reason, userEmail }: SuspendedNoticeProps) {
  const t = (await getMessages()).suspended;
  // The appeal email goes to the support team, so it stays in English.
  const subject = encodeURIComponent("Account suspension appeal — Rasa");
  const body = encodeURIComponent(
    `Hello Rasa support,\n\nI would like to appeal the suspension on my account${
      userEmail ? ` (${userEmail})` : ""
    }.\n\nReason shown: ${reason || "Not specified"}\n\nDetails:\n`,
  );

  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-sand px-gutter py-12">
      <div className="shadow-card w-full max-w-md rounded-r3 border border-line bg-card p-6 desk:p-8">
        <div className="flex items-center gap-3">
          <RasaMark className="size-9" />
          <span className="text-h2 text-ink">Rasa</span>
        </div>

        <span className="mt-6 inline-flex h-7 items-center rounded-tag bg-red-tint px-2.5 text-cap font-semibold text-alert">
          {t.badge}
        </span>

        <h1 className="mt-3 text-h1 text-ink">{t.title}</h1>
        <p className="mt-2 text-base text-mute">
          {t.body}
        </p>

        <div className="mt-5 rounded-r2 border border-line bg-sand p-4">
          <p className="text-cap font-semibold text-mute">{t.reason}</p>
          <p className="mt-1 text-base text-ink">
            {reason?.trim() || t.defaultReason}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <a
            href={`mailto:${CONTACT.email}?subject=${subject}&body=${body}`}
            className="inline-flex h-13 w-full items-center justify-center rounded-btn bg-leaf px-5 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep"
          >
            {t.appeal}
          </a>
          <Link
            href="/"
            className="inline-flex h-11 w-full items-center justify-center rounded-btn border border-line bg-card px-5 text-base font-semibold text-ink transition-colors duration-150 hover:bg-chip"
          >
            {t.home}
          </Link>
        </div>
      </div>
    </main>
  );
}
