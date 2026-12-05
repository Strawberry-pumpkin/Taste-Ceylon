"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { decideContentAction } from "@/lib/actions/admin";
import type { AdminPendingClass } from "@/lib/admin/types";
import { formatDuration, formatPrice } from "@/lib/format";
import { useAdminFeedback } from "./AdminShell";
import { ConfirmDialog } from "./ConfirmDialog";

export function ContentSection({ classes }: { classes: AdminPendingClass[] }) {
  const router = useRouter();
  const { triggerUndo, showNotice } = useAdminFeedback();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sendBackTarget, setSendBackTarget] = useState<AdminPendingClass | null>(null);

  async function publishClass(cls: AdminPendingClass) {
    setBusyId(cls.id);
    const res = await decideContentAction({
      classId: cls.id,
      decision: "publish",
      fixNote: "Approved for publishing.",
    });
    setBusyId(null);

    if (!res.ok) {
      showNotice(res.error ?? "Could not publish class.");
      return;
    }

    triggerUndo({
      kind: "content",
      targetId: cls.id,
      decision: "publish",
      reason: "Approved for publishing.",
      label: `Published "${cls.title}"`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">Classes &amp; recipes</h1>
        <p className="mt-1 text-base text-mute">
          Check title, allergens, pricing, and schedule before publishing to learners.
        </p>
      </div>

      {classes.length === 0 ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">Nothing waiting for review</p>
          <p className="mt-1 text-sm text-mute">Submitted cook classes appear here until published.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 desk:grid-cols-2">
          {classes.map((cls) => {
            const busy = busyId === cls.id;
            return (
              <li
                key={cls.id}
                className="shadow-card flex flex-col justify-between rounded-r3 border border-line bg-card p-5 desk:p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-cap text-mute">New class by {cls.cookName}</p>
                    <span className="text-sm font-bold tabular-nums text-ink">
                      {formatPrice(Math.round(cls.priceCents / 100))}
                    </span>
                  </div>

                  <h2 className="mt-1 text-h2 text-ink">{cls.title}</h2>
                  <div className="mt-3">
                    <span className="inline-flex h-7 items-center rounded-tag bg-sand px-2.5 text-cap font-semibold text-leaf-done">
                      ✓ Ready for review
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-mute">
                    {cls.cookCity} · {formatDuration(cls.durationMinutes)} · Spoken{" "}
                    {cls.spokenLang.toUpperCase()} · Starts{" "}
                    {new Date(cls.startsAt).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  <p className="mt-3 text-sm text-ink">{cls.description || "No description provided."}</p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => publishClass(cls)}
                    className="inline-flex h-11 items-center justify-center rounded-btn bg-leaf px-4 text-sm font-semibold text-on-dark transition-colors hover:bg-leaf-deep disabled:opacity-60"
                  >
                    {busy ? "Publishing…" : "Publish"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setSendBackTarget(cls)}
                    className="inline-flex h-11 items-center justify-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip disabled:opacity-60"
                  >
                    Send back with a note
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(sendBackTarget)}
        title={`Send "${sendBackTarget?.title ?? ""}" back?`}
        description="The cook will see this fix note at the top of Chef studio so they can edit and resubmit."
        confirmLabel="Send back"
        danger={false}
        reasonPlaceholder="e.g. Add fish allergen tag and clarify coconut milk quantity."
        onCancel={() => setSendBackTarget(null)}
        onConfirm={async (fixNote) => {
          if (!sendBackTarget) return;
          const target = sendBackTarget;
          setSendBackTarget(null);
          setBusyId(target.id);
          const res = await decideContentAction({
            classId: target.id,
            decision: "send_back",
            fixNote,
          });
          setBusyId(null);
          if (!res.ok) {
            showNotice(res.error ?? "Could not send class back.");
            return;
          }
          showNotice(`Sent "${target.title}" back with fix note.`);
          router.refresh();
        }}
      />
    </div>
  );
}
