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
        <ul className="space-y-4">
          {cooks.map((cook) => {
            const checks = [
              { label: "ID checked", done: cook.idChecked },
              { label: "Food-safety certificate", done: cook.foodSafetyChecked },
              { label: "Kitchen walkthrough", done: cook.kitchenVideoChecked },
              { label: "Trial class", done: cook.trialDone },
            ];
            const busy = busyId === cook.userId;

            return (
              <li
                key={cook.userId}
                className="shadow-card rounded-r3 border border-line bg-card p-5 desk:p-6"
              >
                <div className="flex flex-col gap-4 desk:flex-row desk:items-start desk:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-h2 text-ink">{cook.fullName}</h2>
                      <span className="inline-flex h-7 items-center rounded-tag bg-amber-tint px-2.5 text-cap font-semibold text-amber">
                        Pending review
                      </span>
                    </div>
                    <p className="text-sm text-mute">
                      {cook.city} · {cook.region} region · {cook.speciality} · Teaches in{" "}
                      {cook.teachLangs.join(", ").toUpperCase()}
                    </p>
                    <p className="text-base text-ink">{cook.bio}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      showNotice(`Reminder queued for ${cook.fullName} to finish onboarding checks.`)
                    }
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-btn border border-line bg-sand px-4 text-sm font-semibold text-ink hover:bg-chip"
                  >
                    Send a reminder
                  </button>
                </div>

                {/* Four onboarding checks */}
                <ul className="mt-4 grid grid-cols-2 gap-2.5 desk:grid-cols-4">
                  {checks.map((chk) => (
                    <li
                      key={chk.label}
                      className={`flex items-center gap-2 rounded-r1 border px-3 py-2.5 text-sm ${
                        chk.done
                          ? "border-leaf-done/30 bg-sand font-semibold text-leaf-done"
                          : "border-line bg-sand text-mute"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`inline-flex size-5 shrink-0 items-center justify-center rounded-tag ${
                          chk.done ? "bg-leaf-done text-on-dark" : "border border-line bg-card"
                        }`}
                      >
                        {chk.done ? <CheckIcon className="size-3.5" /> : null}
                      </span>
                      <span className="truncate">{chk.label}</span>
                    </li>
                  ))}
                </ul>

                {/* Signed cook-docs links */}
                {cook.docs.length > 0 ? (
                  <div className="mt-4 rounded-r2 border border-line bg-sand p-3.5">
                    <p className="text-cap font-semibold text-mute">Uploaded documents (cook-docs)</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {cook.docs.map((doc) =>
                        doc.signedUrl ? (
                          <a
                            key={doc.label}
                            href={doc.signedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 items-center rounded-r1 border border-line bg-card px-3.5 text-sm font-semibold text-leaf underline underline-offset-2 hover:bg-chip"
                          >
                            View {doc.label}
                          </a>
                        ) : (
                          <span
                            key={doc.label}
                            className="inline-flex h-10 items-center rounded-r1 border border-line bg-card px-3.5 text-sm text-mute"
                          >
                            {doc.label} (no link)
                          </span>
                        ),
                      )}
                    </div>
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-2.5">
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
                    className="inline-flex h-12 items-center justify-center rounded-btn bg-leaf px-5 text-base font-semibold text-on-dark transition-colors hover:bg-leaf-deep disabled:opacity-60"
                  >
                    {busy ? "Saving…" : "Approve cook"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDialog({ cook, decision: "changes" })}
                    className="inline-flex h-12 items-center justify-center rounded-btn border border-line bg-card px-4 text-base font-semibold text-ink hover:bg-chip disabled:opacity-60"
                  >
                    Request changes
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDialog({ cook, decision: "reject" })}
                    className="inline-flex h-12 items-center justify-center rounded-btn border border-alert/30 bg-red-tint px-4 text-base font-semibold text-alert disabled:opacity-60"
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
