"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon } from "@/components/layout/icons";
import { decideCookAction } from "@/lib/actions/admin";
import type { AdminCookApplication, CookDecision } from "@/lib/admin/types";
import { useAdminFeedback } from "./AdminShell";
import { ConfirmDialog } from "./ConfirmDialog";

export function CooksSection({ cooks }: { cooks: AdminCookApplication[] }) {
  const router = useRouter();
  const { triggerUndo, showNotice } = useAdminFeedback();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{
    cook: AdminCookApplication;
    decision: "changes" | "reject";
  } | null>(null);

  async function runCookDecision(
    cook: AdminCookApplication,
    decision: CookDecision,
    reason: string,
  ) {
    setBusyId(cook.userId);
    const res = await decideCookAction({
      userId: cook.userId,
      decision,
      reason,
    });
    setBusyId(null);

    if (!res.ok) {
      showNotice(res.error ?? "Could not update cook application.");
      return;
    }

    if (decision === "approve") {
      triggerUndo({
        kind: "cook",
        targetId: cook.userId,
        decision,
        reason,
        label: `Approved ${cook.fullName}`,
      });
    } else {
      showNotice(
        decision === "changes"
          ? `Requested changes from ${cook.fullName}.`
          : `Rejected application for ${cook.fullName}.`,
      );
    }
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">New cooks</h1>
        <p className="mt-1 text-base text-mute">
          Verify identity, food-safety certificate, kitchen video, and trial class before approving.
        </p>
      </div>

      {cooks.length === 0 ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">No pending cook applications</p>
          <p className="mt-1 text-sm text-mute">New sign-ups who choose &ldquo;Teach as a cook&rdquo; appear here.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 desk:grid-cols-2">
          {cooks.map((cook) => {
            const checks = [
              { label: "ID verified", done: cook.idChecked },
              { label: "Food-safety certificate", done: cook.foodSafetyChecked },
              { label: "Kitchen video", done: cook.kitchenVideoChecked },
              { label: "Trial class", done: cook.trialDone },
            ];
            const doneCount = checks.filter((c) => c.done).length;
            const ready = doneCount === checks.length;
            const firstName = cook.fullName.split(/\s+/)[0] || "cook";
            const initials = cook.fullName
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0])
              .join("")
              .toUpperCase();
            const busy = busyId === cook.userId;

            return (
              <li
                key={cook.userId}
                className="shadow-card flex flex-col justify-between rounded-r3 border border-line bg-card p-5 desk:p-6"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-avatar text-sm font-semibold text-ink"
                    >
                      {initials || "CK"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-base font-semibold text-ink">{cook.fullName}</h2>
                      <p className="text-cap text-mute">
                        {cook.city} · {cook.speciality}
                      </p>
                      <p className="text-cap text-mute">
                        Teaches in {cook.teachLangs.join(", ").toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <span
                      className={`inline-flex h-7 items-center rounded-tag px-2.5 text-cap font-semibold ${
                        ready ? "bg-sand text-leaf-done" : "bg-amber-tint text-amber"
                      }`}
                    >
                      {ready ? "✓ Ready to approve" : `${doneCount} of 4 checks done`}
                    </span>
                  </div>

                  {/* Four onboarding checks */}
                  <ul className="mt-3 space-y-2">
                    {checks.map((chk) => (
                      <li
                        key={chk.label}
                        className={`flex items-center gap-2.5 text-sm ${
                          chk.done ? "text-ink" : "text-mute"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`inline-flex size-5 shrink-0 items-center justify-center rounded-tag ${
                            chk.done ? "text-leaf-done" : "text-amber"
                          }`}
                        >
                          {chk.done ? <CheckIcon className="size-4" /> : "•"}
                        </span>
                        <span className="truncate">{chk.label}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Signed cook-docs links */}
                  {cook.docs.length > 0 ? (
                    <div className="mt-4 rounded-r2 border border-line bg-sand p-3">
                      <p className="text-cap font-semibold text-mute">Uploaded documents</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {cook.docs.map((doc) =>
                          doc.signedUrl ? (
                            <a
                              key={doc.label}
                              href={doc.signedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-9 items-center rounded-r1 border border-line bg-card px-3 text-cap font-semibold text-leaf underline underline-offset-2 hover:bg-chip"
                            >
                              View {doc.label}
                            </a>
                          ) : (
                            <span
                              key={doc.label}
                              className="inline-flex h-9 items-center rounded-r1 border border-line bg-card px-3 text-cap text-mute"
                            >
                              {doc.label} (no link)
                            </span>
                          ),
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  {ready ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runCookDecision(
                          cook,
                          "approve",
                          "All four onboarding checks verified.",
                        )
                      }
                      className="inline-flex h-11 items-center justify-center rounded-btn bg-leaf px-4 text-sm font-semibold text-on-dark transition-colors hover:bg-leaf-deep disabled:opacity-60"
                    >
                      {busy ? "Saving…" : `Approve ${firstName}`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        showNotice(`Reminder queued for ${cook.fullName} to finish onboarding checks.`)
                      }
                      className="inline-flex h-11 items-center justify-center rounded-btn bg-leaf px-4 text-sm font-semibold text-on-dark transition-colors hover:bg-leaf-deep"
                    >
                      Send a reminder
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDialog({ cook, decision: "changes" })}
                    className="inline-flex h-11 items-center justify-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip disabled:opacity-60"
                  >
                    Ask for changes
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDialog({ cook, decision: "reject" })}
                    className="inline-flex h-11 items-center justify-center rounded-btn border border-alert/30 bg-red-tint px-4 text-sm font-semibold text-alert disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(dialog)}
        title={
          dialog?.decision === "reject"
            ? `Reject ${dialog.cook.fullName}?`
            : `Request changes from ${dialog?.cook.fullName ?? ""}`
        }
        description={
          dialog?.decision === "reject"
            ? "This closes their application and emails the reason."
            : "Tell the cook which document or check needs updating."
        }
        confirmLabel={dialog?.decision === "reject" ? "Reject application" : "Send request"}
        danger={dialog?.decision === "reject"}
        initialReason={
          dialog?.decision === "changes"
            ? "Please upload a clearer kitchen walkthrough video."
            : ""
        }
        onCancel={() => setDialog(null)}
        onConfirm={async (reason) => {
          if (!dialog) return;
          const target = dialog;
          setDialog(null);
          await runCookDecision(target.cook, target.decision, reason);
        }}
      />
    </div>
  );
}
