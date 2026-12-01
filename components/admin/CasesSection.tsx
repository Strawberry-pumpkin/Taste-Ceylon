"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { decideCaseAction } from "@/lib/actions/admin";
import type { AdminCase, CaseDecision, ReportPriority } from "@/lib/admin/types";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { useAdminFeedback } from "./AdminShell";
import { ConfirmDialog } from "./ConfirmDialog";

const PRIORITY_META: Record<
  ReportPriority,
  { label: string; badgeClass: string; iconLabel: string }
> = {
  urgent: { label: "Urgent", badgeClass: "bg-red-tint text-alert", iconLabel: "!" },
  soon: { label: "Soon", badgeClass: "bg-amber-tint text-amber", iconLabel: "•" },
  later: { label: "Later", badgeClass: "bg-blue-tint text-blue", iconLabel: "–" },
};

const ACTION_LABELS: Record<CaseDecision, string> = {
  dismiss: "Dismiss report",
  warn: "Send warning",
  remove_content: "Unpublish class",
  refund: "Refund learner",
  suspend: "Suspend account",
};

type CasesSectionProps = {
  cases: AdminCase[];
  initialCaseId?: string;
};

export function CasesSection({ cases, initialCaseId }: CasesSectionProps) {
  const router = useRouter();
  const { triggerUndo, showNotice } = useAdminFeedback();

  const [selectedId, setSelectedId] = useState<string | null>(
    initialCaseId && cases.some((c) => c.id === initialCaseId)
      ? initialCaseId
      : cases[0]?.id ?? null,
  );
  // On phones (<900px), list is shown first unless initialCaseId was passed explicitly.
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(Boolean(initialCaseId));
  const [draftNote, setDraftNote] = useState<{ caseId: string; value: string } | null>(null);
  const [draftReason, setDraftReason] = useState<{ caseId: string; value: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);

  const selected = useMemo(
    () => cases.find((c) => c.id === selectedId) ?? cases[0] ?? null,
    [cases, selectedId],
  );

  const note = selected && draftNote?.caseId === selected.id ? draftNote.value : "";
  const reasonOverride =
    selected && draftReason?.caseId === selected.id
      ? draftReason.value
      : selected?.suggestedReason ?? "";

  // Optional Realtime subscription for incoming report inserts (PDF p.12)
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const channel = supabase
      .channel("admin-reports-feed")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "reports" },
        () => {
          router.refresh();
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router]);

  const moveSelection = useCallback(
    (delta: 1 | -1) => {
      if (!cases.length) return;
      const idx = cases.findIndex((c) => c.id === selected?.id);
      const nextIdx = idx < 0 ? 0 : Math.max(0, Math.min(cases.length - 1, idx + delta));
      setSelectedId(cases[nextIdx].id);
    },
    [cases, selected?.id],
  );

  // J / K keyboard shortcuts on desktop (PDF p.12)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "j" || e.key === "J") moveSelection(1);
      if (e.key === "k" || e.key === "K") moveSelection(-1);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moveSelection]);

  const grouped = useMemo(() => {
    const groups: Record<ReportPriority, AdminCase[]> = { urgent: [], soon: [], later: [] };
    for (const item of cases) {
      groups[item.priority].push(item);
    }
    return groups;
  }, [cases]);

  async function runDecision(decision: CaseDecision, reasonText: string) {
    if (!selected) return;
    setBusy(true);
    const currentIndex = cases.findIndex((c) => c.id === selected.id);
    const nextCase = cases[currentIndex + 1] ?? cases[currentIndex - 1] ?? null;

    const res = await decideCaseAction({
      id: selected.id,
      decision,
      reason: reasonText,
      note: note.trim() || undefined,
    });
    setBusy(false);

    if (!res.ok) {
      showNotice(res.error ?? "Could not save decision.");
      return;
    }

    if (decision !== "suspend") {
      triggerUndo({
        kind: "case",
        targetId: selected.id,
        decision,
        reason: reasonText,
        note: note.trim() || undefined,
        label: `${ACTION_LABELS[decision]} saved`,
      });
    } else {
      showNotice("Account suspended and logged.");
    }

    setSelectedId(nextCase?.id ?? null);
    if (!nextCase) setMobileShowDetail(false);
    router.refresh();
  }

  function handleActionClick(decision: CaseDecision) {
    if (!selected) return;
    if (decision === "suspend") {
      setConfirmSuspendOpen(true);
      return;
    }
    const reason = reasonOverride.trim() || selected.suggestedReason;
    void runDecision(decision, reason);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 text-ink desk:text-h1-desk">Cases to review</h1>
          <p className="mt-1 text-sm text-mute">
            {cases.length} open · Use <kbd className="rounded-tag border border-line bg-card px-1.5 py-0.5 text-cap text-ink">J</kbd> /{" "}
            <kbd className="rounded-tag border border-line bg-card px-1.5 py-0.5 text-cap text-ink">K</kbd> on desktop to move between cases.
          </p>
        </div>
      </div>

      {cases.length === 0 ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">No open cases</p>
          <p className="mt-1 text-sm text-mute">New user reports and automatic safety checks will appear here.</p>
        </div>
      ) : (
        <div className="grid min-w-0 gap-5 desk:grid-cols-[360px_minmax(0,1fr)] desk:items-start">
          {/* Case list (hidden on mobile when detail is open) */}
          <div className={`min-w-0 space-y-5 ${mobileShowDetail ? "hidden desk:block" : "block"}`}>
            {(["urgent", "soon", "later"] as const).map((priority) => {
              const items = grouped[priority];
              if (!items.length) return null;
              const meta = PRIORITY_META[priority];
              return (
                <section key={priority} aria-label={`${meta.label} cases`} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className={`inline-flex h-7 items-center gap-1.5 rounded-tag px-2.5 text-cap font-semibold ${meta.badgeClass}`}>
                      <span aria-hidden="true">{meta.iconLabel}</span>
                      {meta.label}
                    </span>
                    <span className="text-cap tabular-nums text-mute">{items.length}</span>
                  </div>

                  <ul className="space-y-2">
                    {items.map((c) => {
                      const active = selected?.id === c.id;
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(c.id);
                              setMobileShowDetail(true);
                            }}
                            className={`shadow-card flex w-full min-w-0 flex-col gap-1.5 rounded-r2 border p-4 text-left transition-colors duration-150 ${
                              active
                                ? "border-ink bg-card ring-2 ring-ink"
                                : "border-line bg-card hover:border-mute"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-cap font-semibold uppercase tracking-wide text-mute">
                                {c.type} · {c.source === "auto" ? "Auto check" : "User report"}
                              </span>
                              <span className="text-cap tabular-nums text-mute">
                                {c.reportCount}×
                              </span>
                            </div>
                            <p className="line-clamp-2 text-base font-semibold text-ink">
                              {c.summary}
                            </p>
                            <p className="truncate text-sm text-mute">
                              {c.subjectName} ({c.subjectMaskedEmail})
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>

          {/* Case detail */}
          {selected ? (
            <section
              aria-label="Case detail"
              className={`shadow-card min-w-0 space-y-5 rounded-r3 border border-line bg-card p-5 desk:sticky desk:top-6 desk:p-6 ${
                mobileShowDetail ? "block" : "hidden desk:block"
              }`}
            >
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-sand px-4 text-sm font-semibold text-ink desk:hidden"
              >
                <span aria-hidden="true">←</span> All cases
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex h-7 items-center gap-1.5 rounded-tag px-2.5 text-cap font-semibold ${
                    PRIORITY_META[selected.priority].badgeClass
                  }`}
                >
                  <span aria-hidden="true">{PRIORITY_META[selected.priority].iconLabel}</span>
                  {PRIORITY_META[selected.priority].label}
                </span>
                <span className="inline-flex h-7 items-center rounded-tag bg-chip px-2.5 text-cap font-semibold capitalize text-ink">
                  {selected.type}
                </span>
                <span className="text-cap text-mute">
                  {selected.source === "auto" ? "Automatic check" : "Learner / cook report"} ·{" "}
                  {selected.reportCount} {selected.reportCount === 1 ? "report" : "reports"}
                </span>
              </div>

              <div>
                <h2 className="text-h2 text-ink">{selected.summary}</h2>
                <p className="mt-1 text-sm text-mute">
                  Account: <span className="font-semibold text-ink">{selected.subjectName}</span> ·{" "}
                  {selected.subjectMaskedEmail}
                  {selected.classTitle ? ` · Class: ${selected.classTitle}` : ""}
                </p>
              </div>

              {/* Evidence box (no card numbers or raw payment details) */}
              <div className="rounded-r2 border border-line bg-sand p-4">
                <p className="text-cap font-semibold text-mute">Evidence</p>
                <dl className="mt-2 grid grid-cols-1 gap-2 desk:grid-cols-2">
                  {Object.entries(selected.evidence).map(([key, value]) => (
                    <div key={key} className="min-w-0">
                      <dt className="text-cap capitalize text-mute">{key.replaceAll("_", " ")}</dt>
                      <dd className="truncate text-sm font-semibold text-ink">{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* ONE Suggested action card */}
              <div className="rounded-r2 border border-line bg-sand p-4">
                <p className="text-cap font-semibold text-leaf">Suggested action</p>
                <p className="mt-1 text-base font-semibold text-ink">
                  {ACTION_LABELS[selected.suggestedAction]}
                </p>
                <p className="mt-1 text-sm text-mute">
                  {selected.suggestedAction === "refund"
                    ? "Refunds the affected booking and closes any matching refund request."
                    : selected.suggestedAction === "suspend"
                      ? "Pauses the account immediately and notifies the user with your reason."
                      : "Updates the case and logs this decision to Activity log."}
                </p>

                <div className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="case-reason" className="block text-sm font-semibold text-ink">
                      Reason (pre-filled)
                    </label>
                    <input
                      id="case-reason"
                      type="text"
                      value={reasonOverride}
                      onChange={(e) => setDraftReason({ caseId: selected.id, value: e.target.value })}
                      className="mt-1 h-12 w-full rounded-r1 border border-line bg-card px-3.5 text-base text-ink"
                    />
                  </div>
                  <div>
                    <label htmlFor="case-note" className="block text-sm font-semibold text-ink">
                      Internal staff note <span className="font-normal text-mute">(optional)</span>
                    </label>
                    <input
                      id="case-note"
                      type="text"
                      value={note}
                      onChange={(e) => setDraftNote({ caseId: selected.id, value: e.target.value })}
                      placeholder="Add context for other moderators"
                      className="mt-1 h-12 w-full rounded-r1 border border-line bg-card px-3.5 text-base text-ink placeholder:text-mute"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleActionClick(selected.suggestedAction)}
                    className={`inline-flex h-12 w-full items-center justify-center rounded-btn px-5 text-base font-semibold text-on-dark transition-colors disabled:opacity-60 ${
                      selected.suggestedAction === "suspend"
                        ? "bg-alert hover:opacity-90"
                        : "bg-leaf hover:bg-leaf-deep"
                    }`}
                  >
                    {busy ? "Saving…" : ACTION_LABELS[selected.suggestedAction]}
                  </button>
                </div>
              </div>

              {/* Other actions */}
              <div>
                <p className="text-cap font-semibold text-mute">Other actions</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["dismiss", "warn", "remove_content", "refund", "suspend"] as const)
                    .filter((action) => action !== selected.suggestedAction)
                    .map((action) => (
                      <button
                        key={action}
                        type="button"
                        disabled={busy}
                        onClick={() => handleActionClick(action)}
                        className={`inline-flex h-11 items-center rounded-btn border px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
                          action === "suspend"
                            ? "border-alert/30 bg-red-tint text-alert hover:bg-red-tint"
                            : "border-line bg-card text-ink hover:bg-chip"
                        }`}
                      >
                        {ACTION_LABELS[action]}
                      </button>
                    ))}
                </div>
              </div>

              <ConfirmDialog
                open={confirmSuspendOpen}
                title={`Suspend ${selected.subjectName}?`}
                description="Their next page load will show the suspended screen with this reason until reactivated."
                confirmLabel="Suspend account"
                initialReason={reasonOverride || selected.suggestedReason}
                onCancel={() => setConfirmSuspendOpen(false)}
                onConfirm={async (reason) => {
                  setConfirmSuspendOpen(false);
                  await runDecision("suspend", reason);
                }}
              />
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
