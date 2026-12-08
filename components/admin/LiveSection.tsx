"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { liveModerationAction } from "@/lib/actions/admin";
import type { AdminLiveClass } from "@/lib/admin/types";
import { useAdminFeedback } from "./AdminShell";
import { ConfirmDialog } from "./ConfirmDialog";

export function LiveSection({ liveClasses }: { liveClasses: AdminLiveClass[] }) {
  const router = useRouter();
  const { showNotice } = useAdminFeedback();
  const [selectedId, setSelectedId] = useState<string | null>(liveClasses[0]?.id ?? null);
  const [dialog, setDialog] = useState<{
    cls: AdminLiveClass;
    action: "remove_participant" | "end_class" | "message_cook";
    participantId?: string;
    participantName?: string;
  } | null>(null);

  const selected = useMemo(
    () => liveClasses.find((c) => c.id === selectedId) ?? liveClasses[0] ?? null,
    [liveClasses, selectedId],
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">Live classes</h1>
        <p className="mt-1 text-base text-mute">
          Watch any class quietly. Learners and the cook are not told unless you act.
        </p>
      </div>

      {liveClasses.length === 0 || !selected ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">No live classes running right now</p>
          <p className="mt-1 text-sm text-mute">Active classes with live transcripts appear here.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 desk:flex-row desk:items-start">
          {/* Left column: active live class selector */}
          <ul aria-label="Active live classes" className="w-full shrink-0 space-y-2.5 desk:w-72">
            {liveClasses.map((cls) => {
              const isSelected = cls.id === selected.id;
              return (
                <li key={cls.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(cls.id)}
                    aria-pressed={isSelected}
                    className={`shadow-card flex w-full items-start gap-3 rounded-r2 border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-ink bg-card"
                        : "border-line bg-card hover:border-mute"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-2.5 shrink-0 rounded-full bg-alert"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{cls.title}</p>
                      <p className="mt-0.5 truncate text-cap text-mute">
                        {cls.cookName} · <span className="tabular-nums">{cls.viewerCount}</span> watching
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Right column: silent stream player, transcript, and participants */}
          <section className="shadow-card min-w-0 flex-1 overflow-hidden rounded-r3 border border-line bg-card">
            {/* TODO(live-video): Replace this placeholder with VideoRoom.join(selected.id, "moderator") once app/(learner)/live/[id] and app/(cook)/studio/live/[id] video streaming is implemented. */}
            <div className="relative aspect-video w-full bg-live-bg p-4 text-on-dark">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-7 items-center gap-1.5 rounded-badge bg-alert px-2.5 text-cap font-semibold text-on-dark">
                  <span aria-hidden="true" className="size-2 rounded-full bg-on-dark" />
                  LIVE
                </span>
                <span className="inline-flex h-7 items-center rounded-badge bg-card/15 px-3 text-cap font-semibold text-on-dark">
                  Watching quietly
                </span>
              </div>

              <div className="flex h-[calc(100%-2.5rem)] flex-col items-center justify-center px-4 text-center">
                <p className="text-base font-semibold text-on-dark">
                  Live video feed placeholder ({selected.title})
                </p>
                <p className="mt-1 max-w-md text-sm text-on-dark-mute">
                  Live video streaming is not connected yet. Once the live classroom video provider is
                  implemented, this player will stream {selected.cookName}&rsquo;s feed silently for
                  moderation.
                </p>
              </div>
            </div>

            <div className="space-y-5 p-5 desk:p-6">
              <div className="flex flex-col gap-3 desk:flex-row desk:items-center desk:justify-between">
                <div className="min-w-0">
                  <h2 className="text-h2 text-ink">{selected.title}</h2>
                  <p className="mt-0.5 text-sm text-mute">
                    {selected.cookName} ({selected.cookCity}) ·{" "}
                    <span className="tabular-nums">{selected.viewerCount}</span> learners
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDialog({ cls: selected, action: "message_cook" })}
                    className="inline-flex h-11 items-center rounded-btn border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
                  >
                    Message cook
                  </button>
                  <button
                    type="button"
                    onClick={() => setDialog({ cls: selected, action: "end_class" })}
                    className="inline-flex h-11 items-center rounded-btn bg-alert px-4 text-sm font-semibold text-on-dark"
                  >
                    End class
                  </button>
                </div>
              </div>

              {/* Live transcript */}
              <div>
                <p className="text-sm font-semibold text-ink">Live transcript</p>
                <ul className="mt-2.5 space-y-2.5">
                  {selected.transcript.map((line) => (
                    <li key={line.id} className="rounded-r1 border border-line bg-sand p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-si text-sm text-mute">{line.originalSi}</p>
                        <span className="shrink-0 text-cap tabular-nums text-mute">{line.time}</span>
                      </div>
                      <p className="mt-1 text-base font-semibold text-ink">{line.translation}</p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* In the class */}
              <div>
                <p className="text-sm font-semibold text-ink">
                  In the class ({selected.participants.length})
                </p>
                {selected.participants.length === 0 ? (
                  <p className="mt-2 text-sm text-mute">No learners in the room yet.</p>
                ) : (
                  <ul className="mt-2.5 space-y-2">
                    {selected.participants.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-r1 border border-line bg-sand px-3.5 py-2.5"
                      >
                        <span className="truncate text-sm font-semibold text-ink">{p.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDialog({
                              cls: selected,
                              action: "remove_participant",
                              participantId: p.id,
                              participantName: p.name,
                            })
                          }
                          className="inline-flex h-9 shrink-0 items-center rounded-r1 border border-line bg-card px-3 text-cap font-semibold text-alert hover:bg-red-tint"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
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
