"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarIcon, ClockIcon, StarIcon } from "@/components/layout/icons";
import { SessionTime } from "@/components/SessionTime";
import type { LiveClass } from "@/content/classes";
import { formatDuration, formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n/format";
import { useLang, useMessages } from "@/lib/i18n/client";

/**
 * Compact class card (Home): square photo left, title, cook · city, then rating, length,
 * next session and price. The Classes page uses the larger 16:9 ClassCard.
 */
export function ClassRowCard({ liveClass: c }: { liveClass: LiveClass }) {
  const t = useMessages().cards;
  const lang = useLang();
  return (
    <Link
      href={`/classes/${c.id}`}
      className="shadow-card flex h-full min-w-0 items-center gap-4 rounded-r2 border border-line bg-card p-4 transition-colors duration-150 hover:border-mute/40"
    >
      <div className="relative size-22 shrink-0 overflow-hidden rounded-btn bg-chip">
        <Image src={c.image} alt={c.imageAlt} fill sizes="88px" className="object-cover" />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 text-base font-semibold text-ink">{c.title}</h3>
        <p className="truncate text-sm text-mute">
          {c.cook.name} · {c.cook.city}
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mute">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <StarIcon className="size-4" />
            <span className="sr-only">{fill(t.rated, { rating: c.rating.toFixed(1) })}</span>
            <span aria-hidden="true">{c.rating.toFixed(1)}</span>
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <ClockIcon className="size-4" />
            <span className="sr-only">{t.length} </span>
            {formatDuration(c.durationMinutes, lang)}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <CalendarIcon className="size-4" />
            <span className="sr-only">{t.nextSession} </span>
            <SessionTime iso={c.nextSession} />
          </span>
          <span className="font-bold text-ink tabular-nums">
            <span className="sr-only">{t.price} </span>
            {formatPrice(c.priceUsd)}
          </span>
        </p>
      </div>
    </Link>
  );
}
