import Link from "next/link";
import type { AdminActionLog, AdminCounts } from "@/lib/admin/types";

type HomeSectionProps = {
  greeting: string;
  dateLabel: string;
  counts: AdminCounts;
  urgentCount: number;
  caseTypeCounts: Record<string, number>;
  topCaseId: string | null;
  topCaseSummary: string | null;
  recentActions: AdminActionLog[];
};

const CASE_TYPE_LABELS: Array<{ key: string; label: string }> = [
  { key: "chat", label: "Chat and questions" },
  { key: "noshow", label: "Cook no-shows" },
  { key: "translation", label: "Translations" },
  { key: "payment", label: "Payments" },
  { key: "content", label: "Content" },
];

export function HomeSection({
  greeting,
  dateLabel,
  counts,
  urgentCount,
  caseTypeCounts,
  topCaseId,
  topCaseSummary,
  recentActions,
}: HomeSectionProps) {
  const totalOpenTasks = counts.cases + counts.cooks + counts.content + counts.refunds;
  const maxTypeCount = Math.max(1, ...Object.values(caseTypeCounts));

  const taskRows = [
    {
      label: "Review cases",
      count: counts.cases,
      href: "/admin/cases",
      note: urgentCount > 0 ? `${urgentCount} urgent · about a minute each` : "Grouped urgent to later",
    },
    {
      label: "Approve new cooks",
      count: counts.cooks,
      href: "/admin/cooks",
      note: "Pending verification checks",
    },
    {
      label: "Check classes and recipes",
      count: counts.content,
      href: "/admin/content",
      note: "Before learners can see them",
    },
    {
      label: "Decide refunds",
      count: counts.refunds,
      href: "/admin/refunds",
      note: "Checked against 24h refund policy",
    },
    {
      label: "Live now",
      count: counts.live,
      href: "/admin/live",
      note: counts.live > 0 ? "Active classes running now" : "No active classes",
    },
  ];

  const heroTitle =
    urgentCount > 0
      ? `${urgentCount} urgent case${urgentCount === 1 ? " is" : "s are"} waiting`
      : counts.cases > 0
        ? `${counts.cases} open case${counts.cases === 1 ? " is" : "s are"} waiting`
        : "All cases are cleared";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">{greeting}</h1>
        <p className="mt-1 text-sm text-mute">{dateLabel}</p>
      </div>

      {/* Start-here dark green hero card matching reference */}
      <section className="shadow-card rounded-r3 bg-leaf p-5 text-on-dark desk:p-6">
        <div className="flex flex-col gap-4 desk:flex-row desk:items-center desk:justify-between">
          <div className="min-w-0">
            <h2 className="text-h2 text-on-dark">{heroTitle}</h2>
            <p className="mt-1 text-sm text-on-dark-mute">
              {topCaseSummary
                ? "Start with the most urgent. Each case suggests what to do, and you can undo any decision."
                : "No open reports right now. Check new cooks, classes, or refunds below."}
            </p>
          </div>

          <Link
            href={topCaseId ? `/admin/cases?case=${encodeURIComponent(topCaseId)}` : "/admin/cases"}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-btn bg-cinnamon px-5 text-base font-semibold text-on-dark transition-opacity hover:opacity-90"
          >
            {topCaseId ? "Start reviewing ›" : "Open cases ›"}
          </Link>
        </div>

        <div className="mt-5">
          <p className="text-cap text-on-dark-mute tabular-nums">
            0 of {totalOpenTasks} tasks done today
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-leaf-deep">
            <div className="h-full w-0 rounded-full bg-turmeric" />
          </div>
        </div>
      </section>

      {/* Your tasks vertical list */}
      <section aria-label="Your tasks" className="space-y-3">
        <h2 className="text-h2 text-ink">Your tasks</h2>
        <ul className="shadow-card divide-y divide-line rounded-r2 border border-line bg-card">
          {taskRows.map((row) => (
            <li key={row.href}>
              <Link
                href={row.href}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors duration-150 hover:bg-sand/60"
              >
                <div className="min-w-0">
                  <p className="text-base font-semibold text-ink">{row.label}</p>
                  <p className="truncate text-sm text-mute">{row.note}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {row.count > 0 ? (
                    <span className="inline-flex min-w-7 items-center justify-center rounded-tag bg-cinnamon px-2.5 py-1 text-cap font-semibold tabular-nums text-on-dark">
                      {row.count}
                    </span>
                  ) : (
                    <span className="inline-flex min-w-7 items-center justify-center rounded-tag bg-chip px-2.5 py-1 text-cap font-semibold tabular-nums text-mute">
                      0
                    </span>
                  )}
                  <span aria-hidden="true" className="text-base text-mute">
                    ›
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Bottom 2-column summary: Cases this week + Recent decisions */}
      <div className="grid grid-cols-1 gap-4 desk:grid-cols-2">
        <section className="shadow-card rounded-r2 border border-line bg-card p-5">
          <h2 className="text-h2 text-ink">Cases this week</h2>
          <p className="text-cap text-mute">By type · open queue</p>
          <ul className="mt-4 space-y-3">
            {CASE_TYPE_LABELS.map((item) => {
              const count = caseTypeCounts[item.key] ?? 0;
              const widthPct = Math.round((count / maxTypeCount) * 100);
              return (
                <li key={item.key} className="flex items-center gap-3 text-sm">
                  <span className="w-36 shrink-0 truncate text-ink">{item.label}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-chip">
                    <div
                      className="h-full rounded-full bg-leaf"
                      style={{ width: `${count > 0 ? Math.max(8, widthPct) : 0}%` }}
                    />
                  </div>
                  <span className="w-6 shrink-0 text-right font-semibold tabular-nums text-ink">
                    {count}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="shadow-card rounded-r2 border border-line bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-h2 text-ink">Recent decisions</h2>
            <Link
              href="/admin/log"
              className="text-sm font-semibold text-leaf underline underline-offset-2 hover:no-underline"
            >
              See all
            </Link>
          </div>

          {recentActions.length === 0 ? (
            <p className="mt-3 text-sm text-mute">No admin actions recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {recentActions.map((act) => (
                <li key={act.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {act.action.replaceAll("_", " ")}
                    </p>
                    <p className="truncate text-cap text-mute">
                      {act.actorName} · {act.reason}
                    </p>
                  </div>
                  <time dateTime={act.createdAt} className="shrink-0 text-cap text-mute">
                    {new Date(act.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
