"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { liveModerationAction } from "@/lib/actions/admin";
import type { AdminLiveClass } from "@/lib/admin/types";
import { useAdminFeedback } from "./AdminShell";
import { ConfirmDialog } from "./ConfirmDialog";

export function LiveSection({ liveClasses }: { liveClasses: AdminLiveClass[] }) {
  const router = useRouter();
  const { showNotice } = useAdminFeedback();
  const [dialog, setDialog] = useState<{
    cls: AdminLiveClass;
    action: "remove_participant" | "end_class" | "message_cook";
    participantId?: string;
    participantName?: string;
  } | null>(null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">Live now</h1>
        <p className="mt-1 text-base text-mute">
          Monitor active classrooms, translated captions, and participants. Every intervention is logged.
        </p>
      </div>

      {liveClasses.length === 0 ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">No live classes running right now</p>
          <p className="mt-1 text-sm text-mute">Active classes with live transcripts appear here.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {liveClasses.map((cls) => (
            <section
              key={cls.id}
              className="shadow-card rounded-r3 border border-line bg-card p-5 desk:p-6"
            >
              <div className="flex flex-col gap-3 desk:flex-row desk:items-center desk:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-7 items-center gap-1.5 rounded-badge bg-alert px-2.5 text-cap font-semibold text-on-dark">
                      LIVE
                    </span>
                    <span className="text-cap tabular-nums text-mute">
                      {cls.viewerCount} watching
                    </span>
                  </div>
                  <h2 className="mt-2 text-h2 text-ink">{cls.title}</h2>
                  <p className="text-sm text-mute">
                    Cook: {cls.cookName} ({cls.cookCity})
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDialog({ cls, action: "message_cook" })}
                    className="inline-flex h-11 items-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
                  >
                    Message cook
                  </button>
                  <button
                    type="button"
                    onClick={() => setDialog({ cls, action: "end_class" })}
                    className="inline-flex h-11 items-center rounded-btn bg-alert px-4 text-sm font-semibold text-on-dark"
                  >
                    End class
                  </button>
                </div>
              </div>

              <div className="mt-5 grid gap-4 desk:grid-cols-2">
                {/* Live transcript */}
                <div className="rounded-r2 border border-line bg-sand p-4">
                  <p className="text-cap font-semibold text-mute">Live transcript</p>
                  <ul className="mt-3 space-y-3">
                    {cls.transcript.map((line) => (
                      <li key={line.id} className="rounded-r1 bg-card p-3 border border-line">
                        <p className="text-cap tabular-nums text-mute">{line.time}</p>
                        <p className="mt-1 font-si text-sm text-mute">{line.originalSi}</p>
                        <p className="mt-0.5 text-base font-semibold text-ink">{line.translation}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Participants */}
                <div className="rounded-r2 border border-line bg-sand p-4">
                  <p className="text-cap font-semibold text-mute">
                    Participants ({cls.participants.length})
                  </p>
                  <ul className="mt-3 space-y-2">
                    {cls.participants.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-r1 border border-line bg-card px-3.5 py-2.5"
                      >
                        <span className="truncate text-sm font-semibold text-ink">{p.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDialog({
                              cls,
                              action: "remove_participant",
                              participantId: p.id,
                              participantName: p.name,
                            })
                          }
                          className="inline-flex h-9 shrink-0 items-center rounded-r1 border border-line bg-sand px-3 text-cap font-semibold text-alert hover:bg-red-tint"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(dialog)}
        title={
          dialog?.action === "end_class"
            ? `End "${dialog.cls.title}" now?`
            : dialog?.action === "remove_participant"
              ? `Remove ${dialog.participantName ?? "participant"}?`
              : `Message ${dialog?.cls.cookName ?? "cook"}`
        }
        description={
          dialog?.action === "end_class"
            ? "Immediately ends the live stream for all learners and logs the reason."
            : dialog?.action === "remove_participant"
              ? "Disconnects this participant from the room and records the reason."
              : "Sends a moderator notice directly to the cook's studio screen."
        }
        confirmLabel={
          dialog?.action === "end_class"
            ? "End class"
            : dialog?.action === "remove_participant"
              ? "Remove participant"
              : "Send message"
        }
        danger={dialog?.action !== "message_cook"}
        reasonPlaceholder={
          dialog?.action === "message_cook"
            ? "Write the message for the cook…"
            : "Write a clear reason for the audit log…"
        }
        onCancel={() => setDialog(null)}
        onConfirm={async (reason) => {
          if (!dialog) return;
          const current = dialog;
          setDialog(null);
          const res = await liveModerationAction({
            classId: current.cls.id,
            action: current.action,
            reason,
            targetUserId: current.participantId,
          });
          if (!res.ok) {
            showNotice(res.error ?? "Could not record live action.");
            return;
          }
          showNotice(
            current.action === "end_class"
              ? "Class ended and logged."
              : current.action === "remove_participant"
                ? `Removed ${current.participantName ?? "participant"} and logged.`
                : `Message sent to ${current.cls.cookName} and logged.`,
          );
          router.refresh();
        }}
      />
    </div>
  );
}
