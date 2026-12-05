import Link from "next/link";
import { ChefHatIcon } from "@/components/layout/icons";
import { formatMoney } from "@/lib/format";
import {
  COOK_SHARE,
  PLUS_CLASS_DISCOUNT,
  SAMPLE_CLASS_PRICE,
  SERVICE_FEE,
  splitClassPrice,
} from "@/lib/pricing";
import { fill } from "@/lib/i18n/format";
import { getLang, getMessages } from "@/lib/i18n/server";

/**
 * About: "Fair to cooks". Pitch + "Teach on Rasa" on the left, and a card showing
 * where a sample class price goes (cook / Rasa) on the right. Stacked on phones.
 * The Rasa share is cinnamon to match the mockup (documented exception in CLAUDE.md).
 */
export async function FairToCooks() {
  const [lang, messages] = await Promise.all([getLang(), getMessages()]);
  const t = messages.about.fair;
  const percent = (share: number) =>
    new Intl.NumberFormat(lang, { style: "percent" }).format(share);
  const split = splitClassPrice(SAMPLE_CLASS_PRICE);
  const rows = [
    { label: t.cook, amount: split.cook, swatch: "bg-leaf" },
    { label: t.rasa, amount: split.rasa, swatch: "bg-cinnamon" },
  ];

  return (
    <section aria-labelledby="fair-title" className="mx-auto w-full max-w-content px-gutter py-12 desk:py-20">
      <div data-reveal-group className="grid items-center gap-8 rounded-r3 border border-(--leaf-tint-line) bg-(--leaf-tint) p-6 desk:grid-cols-2 desk:gap-12 desk:p-10 wide:p-14">
        <div className="min-w-0">
          <span className="inline-flex h-9 items-center gap-2 rounded-full bg-card px-3.5 text-sm font-semibold text-leaf">
            <ChefHatIcon className="size-5" />
            {t.badge}
          </span>
          <h2 id="fair-title" className="mt-4 text-balance text-h1 text-ink desk:text-h1-desk">
            {t.title}
          </h2>
          <p className="mt-3 text-base text-mute">
            {fill(t.body, { share: percent(COOK_SHARE) })}
          </p>
          <Link
            href="/signup?role=cook"
            className="mt-6 inline-flex h-13 items-center rounded-btn bg-leaf px-7 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep active:bg-leaf-deep"
          >
            {t.cta}
          </Link>
        </div>

        <div className="min-w-0 rounded-r2 border border-line bg-card p-6 shadow-card">
          <h3 className="text-h2 font-semibold text-ink">
            {fill(t.whereTitle, { price: formatMoney(SAMPLE_CLASS_PRICE) })}
          </h3>

          {/* Visual only; the list below carries the same numbers for screen readers. */}
          <div aria-hidden="true" className="mt-5 flex h-6 gap-0.5 overflow-hidden rounded-full">
            {rows.map((row) => (
              <span
                key={row.label}
                className={row.swatch}
                style={{ width: `${(row.amount / SAMPLE_CLASS_PRICE) * 100}%` }}
              />
            ))}
          </div>

          <dl className="mt-3">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-center gap-3 border-t border-line py-3.5"
              >
                <span aria-hidden="true" className={`size-4 shrink-0 rounded-tag ${row.swatch}`} />
                <dt className="min-w-0 flex-1 text-base text-ink">{row.label}</dt>
                <dd className="text-base font-bold tabular-nums text-ink">{formatMoney(row.amount)}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-1 text-sm text-mute">
            {fill(t.note, {
              fee: percent(SERVICE_FEE),
              amount: formatMoney(split.serviceFee),
              discount: percent(PLUS_CLASS_DISCOUNT),
            })}
          </p>
        </div>
      </div>
    </section>
  );
}
