import Link from "next/link";
import type { AdminActionLog, AdminCounts } from "@/lib/admin/types";

type HomeSectionProps = {
  counts: AdminCounts;
  topCaseId: string | null;
  topCaseSummary: string | null;
  recentActions: AdminActionLog[];
};

export function HomeSection({
  counts,
  topCaseId,
  topCaseSummary,
  recentActions,
}: HomeSectionProps) {
  const queueCards = [
    { label: "Open cases", count: counts.cases, href: "/admin/cases", note: "Grouped urgent to later" },
    { label: "New cooks", count: counts.cooks, href: "/admin/cooks", note: "Pending verification" },
    { label: "Classes & recipes", count: counts.content, href: "/admin/content", note: "Pending review" },
    { label: "Refund requests", count: counts.refunds, href: "/admin/refunds", note: "Awaiting decision" },
    { label: "Live now", count: counts.live, href: "/admin/live", note: "Active rooms" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">Today&rsquo;s queue</h1>
        <p className="mt-1 text-base text-mute">
          Start with the most urgent case, then clear cook applications, classes, and refunds.
        </p>
      </div>

      {/* Start-here card */}
      <section className="shadow-card rounded-r3 border border-line bg-card p-5 desk:flex desk:items-center desk:justify-between desk:gap-6 desk:p-6">
        <div className="min-w-0">
          <span className="inline-flex h-7 items-center rounded-tag bg-red-tint px-2.5 text-cap font-semibold text-alert">
            {counts.cases > 0 ? `${counts.cases} open cases` : "Queue clear"}
          </span>
          <h2 className="mt-2 text-h2 text-ink">
            {topCaseId ? "Start reviewing the top case" : "All cases are cleared"}
          </h2>
          <p className="mt-1 text-sm text-mute">
            {topCaseSummary ?? "No open reports right now. Check new cooks or refunds below."}
          </p>
        </div>

        <Link
          href={topCaseId ? `/admin/cases?case=${encodeURIComponent(topCaseId)}` : "/admin/cases"}
          className="mt-4 inline-flex h-13 shrink-0 items-center justify-center rounded-btn bg-leaf px-6 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep desk:mt-0"
        >
          {topCaseId ? "Start reviewing" : "Open cases"}
        </Link>
      </section>

      {/* Queue counts */}
      <section aria-label="Queue counts" className="grid grid-cols-2 gap-3 desk:grid-cols-5">
        {queueCards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="shadow-card flex min-w-0 flex-col justify-between rounded-r2 border border-line bg-card p-4 transition-colors duration-150 hover:border-mute"
          >
            <span className="text-sm font-semibold text-ink">{card.label}</span>
            <span className="mt-3 text-h1 tabular-nums text-ink">{card.count}</span>
            <span className="mt-1 text-cap text-mute">{card.note}</span>
          </Link>
        ))}
      </section>

      {/* Last 5 admin actions */}
      <section className="shadow-card rounded-r2 border border-line bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-h2 text-ink">Recent activity</h2>
          <Link
            href="/admin/log"
            className="text-sm font-semibold text-leaf underline underline-offset-2 hover:no-underline"
          >
            Full log
          </Link>
        </div>

        {recentActions.length === 0 ? (
          <p className="mt-3 text-sm text-mute">No admin actions recorded yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {recentActions.map((act) => (
              <li key={act.id} className="flex flex-col gap-1 py-3 desk:flex-row desk:items-center desk:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {act.actorName} · <span className="font-normal text-mute">{act.action.replaceAll("_", " ")}</span>
                  </p>
                  <p className="truncate text-sm text-mute">{act.reason}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-cap text-mute">
                  {act.undoneAt ? (
                    <span className="rounded-tag bg-chip px-2 py-0.5 font-semibold text-ink">Undone</span>
                  ) : null}
                  <time dateTime={act.createdAt}>
                    {new Date(act.createdAt).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
