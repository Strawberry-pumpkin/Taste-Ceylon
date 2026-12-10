import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalendarIcon, ClockIcon, GlobeIcon, StarIcon } from "@/components/layout/icons";
import { PageShell } from "@/components/layout/PageShell";
import { SessionTime } from "@/components/SessionTime";
import { getLanguage } from "@/content/languages";
import { formatDuration, formatMoney, formatPrice } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";
import { getLiveClass } from "@/lib/live-class";
import { classTotalCents } from "@/lib/pricing";
import { auth, entitlements } from "@/lib/services";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type Params = PageProps<"/[lang]/classes/[id]">["params"];
type SearchParams = PageProps<"/[lang]/classes/[id]">["searchParams"];

// Shown after /api/classes/checkout sends the person back. TODO(i18n): this page's other copy is
// still English too; move all of it into messages/en.json together.
const CHECKOUT_NOTES: Record<string, string> = {
  done: "Payment received. Your seat appears in a moment: refresh this page if the button has not changed.",
  error: "We could not start the payment. Please try again.",
  not_connected: "Payments are not connected yet.",
  not_available: "This class is not open for booking.",
  already_access: "You already have access to this class.",
  free_class: "Free classes cannot be booked yet.", // TODO(product): how free classes are booked
};

export default async function ClassPage(props: PageProps<"/[lang]/classes/[id]">) {
  return (
    <PageShell title={(await getMessages()).pages.class}>
      <Suspense fallback={null}>
        <ClassDetail params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function ClassDetail({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const { checkout } = await searchParams;
  const checkoutNote = typeof checkout === "string" ? CHECKOUT_NOTES[checkout] : undefined;
  const liveClass = await getLiveClass(id);
  if (!liveClass) notFound();

  let isLive = false;
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("classes")
        .select("is_live")
        .eq("id", liveClass.id)
        .maybeSingle();
      isLive = Boolean(data?.is_live);
    }
  }

  const session = await auth.getSession();
  const canJoin = session ? await entitlements.canJoin(session.userId, liveClass.id) : true;
  const isPro = session?.plan === "pro";
  // Class price plus the 5% service fee: what the learner is charged.
  const totalUsd = classTotalCents(Math.round(liveClass.priceUsd * 100)) / 100;

  const spoken = getLanguage(liveClass.spokenLanguage);

  return (
    <div className="space-y-6 pb-[calc(var(--tabbar-space)+var(--s8))] desk:grid desk:grid-cols-[minmax(0,1fr)_380px] desk:items-start desk:gap-8 desk:space-y-0 desk:pb-12">
      <div className="min-w-0 space-y-5">
        {checkoutNote ? (
          <p role="status" className="rounded-r1 border border-line bg-card px-4 py-3 text-sm text-ink">
            {checkoutNote}
          </p>
        ) : null}
        <div className="relative aspect-video w-full overflow-hidden rounded-r3 bg-chip">
          <Image
            src={liveClass.image}
            alt={liveClass.imageAlt}
            fill
            sizes="(min-width: 900px) 60vw, 100vw"
            className="object-cover"
          />
          {isLive ? (
            <span className="absolute left-3 top-3 inline-flex h-7 items-center gap-1.5 rounded-badge bg-alert px-2.5 text-cap font-semibold text-on-dark">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-on-dark" />
              LIVE
            </span>
          ) : null}
        </div>

        <div className="space-y-2">
          <h1 className="text-h1 text-ink desk:text-h1-desk">{liveClass.title}</h1>
          <p className="text-base text-mute">
            With <span className="font-semibold text-ink">{liveClass.cook.name}</span>
            {liveClass.cook.city ? ` · ${liveClass.cook.city}` : ""}
          </p>
        </div>

        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-mute">
          {liveClass.rating > 0 ? (
            <li className="inline-flex items-center gap-1.5 tabular-nums">
              <StarIcon className="size-4" />
              {liveClass.rating.toFixed(1)}
            </li>
          ) : null}
          <li className="inline-flex items-center gap-1.5 tabular-nums">
            <ClockIcon className="size-4" />
            {formatDuration(liveClass.durationMinutes)}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <CalendarIcon className="size-4" />
            <SessionTime iso={liveClass.nextSession} />
          </li>
          <li className="inline-flex items-center gap-1.5">
            <GlobeIcon className="size-4" />
            Taught in {spoken.english} · live captions in your language
          </li>
        </ul>

        {liveClass.ingredients && liveClass.ingredients.length > 0 ? (
          <section className="shadow-card rounded-r2 border border-line bg-card p-5">
            <h2 className="text-h2 text-ink">What you&apos;ll need</h2>
            <ul className="mt-3 divide-y divide-line text-base">
              {liveClass.ingredients.map((ing) => (
                <li key={ing.item} className="flex items-baseline justify-between gap-4 py-2">
                  <span className="text-ink">{ing.item}</span>
                  <span className="shrink-0 tabular-nums text-sm text-mute">{ing.amount}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {/* Desktop booking/join card; sticky bottom action on phones */}
      <aside className="fixed inset-x-0 bottom-[var(--tabbar-space)] z-20 bg-gradient-to-t from-sand via-sand/95 to-transparent px-gutter pt-4 pb-2 desk:static desk:z-auto desk:bg-none desk:p-0">
        <div className="desk:shadow-card desk:rounded-r2 desk:border desk:border-line desk:bg-card desk:p-5 desk:space-y-4">
          <div className="hidden desk:flex desk:items-baseline desk:justify-between">
            <span className="text-h1 tabular-nums text-ink">
              {isPro ? "Included with Pro" : formatPrice(liveClass.priceUsd)}
            </span>
            {!isPro ? <span className="text-sm text-mute">per person</span> : null}
          </div>
          {canJoin ? (
            <Link
              href={`/live/${liveClass.id}`}
              className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-btn bg-cinnamon px-6 text-base font-semibold text-on-dark hover:opacity-95"
            >
              {isLive ? "Join live class now" : "Join live class"}
            </Link>
          ) : (
            <div className="space-y-2">
              <form action="/api/classes/checkout" method="post">
                <input type="hidden" name="classId" value={liveClass.id} />
                <button
                  type="submit"
                  className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-btn bg-cinnamon px-6 text-base font-semibold text-on-dark hover:opacity-95"
                >
                  Book &amp; pay {formatMoney(totalUsd)}
                </button>
              </form>
              <Link
                href="/plans"
                className="inline-flex h-11 w-full items-center justify-center rounded-btn border border-line bg-card px-6 text-sm font-semibold text-ink hover:bg-chip"
              >
                Or get Pro for every class
              </Link>
            </div>
          )}
          <p className="hidden text-cap text-mute desk:block">
            {canJoin
              ? "Watch live with real-time translated captions."
              : "Pay once for this class (includes the 5% service fee), or get Pro for every live class."}
          </p>
        </div>
      </aside>
    </div>
  );
}
