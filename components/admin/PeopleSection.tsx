"use client";

import Form from "next/form";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "@/components/layout/icons";
import { setUserStatusAction } from "@/lib/actions/admin";
import type { AdminPerson } from "@/lib/admin/types";
import { useAdminFeedback } from "./AdminShell";
import { ConfirmDialog } from "./ConfirmDialog";

export function PeopleSection({
  people,
  initialQuery,
}: {
  people: AdminPerson[];
  initialQuery: string;
}) {
  const router = useRouter();
  const { triggerUndo, showNotice } = useAdminFeedback();
  const [suspendTarget, setSuspendTarget] = useState<AdminPerson | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function reactivatePerson(person: AdminPerson) {
    setBusyId(person.id);
    const reason = "Account reactivated by staff review.";
    const res = await setUserStatusAction({
      userId: person.id,
      status: "active",
      reason,
    });
    setBusyId(null);
    if (!res.ok) {
      showNotice(res.error ?? "Could not reactivate account.");
      return;
    }
    triggerUndo({
      kind: "user",
      targetId: person.id,
      decision: "active",
      reason,
      label: `Reactivated ${person.fullName}`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">People</h1>
        <p className="mt-1 text-base text-mute">
          Search learners and cooks by name or email. Emails stay masked in the directory.
        </p>
      </div>

      <Form action="/admin/people" role="search" className="relative flex gap-2">
        <div className="relative flex-1">
          <label htmlFor="people-search" className="sr-only">
            Search people by name or email
          </label>
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-mute" />
          <input
            id="people-search"
            type="search"
            name="q"
            defaultValue={initialQuery}
            placeholder="Search by name or email"
            className="h-13 w-full rounded-r1 border border-line bg-card pl-12 pr-4 text-base text-ink placeholder:text-mute"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-13 shrink-0 items-center rounded-btn bg-leaf px-5 text-base font-semibold text-on-dark hover:bg-leaf-deep"
        >
          Search
        </button>
      </Form>

      {people.length === 0 ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">No matching accounts</p>
          <p className="mt-1 text-sm text-mute">Try a shorter name or email prefix.</p>
        </div>
      ) : (
        <ul className="shadow-card divide-y divide-line rounded-r2 border border-line bg-card">
          {people.map((person) => {
            const busy = busyId === person.id;
            const initials = person.fullName
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0])
              .join("")
              .toUpperCase();
            return (
              <li
                key={person.id}
                className="flex flex-col gap-4 p-4 desk:flex-row desk:items-center desk:justify-between desk:p-5"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-avatar text-sm font-semibold text-ink"
                  >
                    {initials || "MB"}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="truncate text-base font-semibold text-ink">{person.fullName}</h2>
                    <p className="truncate text-sm text-mute">
                      <span className="capitalize">{person.role}</span> · {person.maskedEmail}
                      {person.city ? ` · ${person.city}` : ""}
                    </p>
                    {person.status === "suspended" && person.suspendedReason ? (
                      <p className="text-cap text-alert">Reason: {person.suspendedReason}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {person.reportCount > 0 ? (
                    <span className="inline-flex h-7 items-center rounded-tag bg-amber-tint px-2.5 text-cap font-semibold text-amber tabular-nums">
                      {person.reportCount} {person.reportCount === 1 ? "report" : "reports"}
                    </span>
                  ) : null}
                  <span
                    className={`inline-flex h-7 items-center rounded-tag px-2.5 text-cap font-semibold ${
                      person.status === "suspended"
                        ? "bg-red-tint text-alert"
                        : "bg-sand text-leaf-done"
                    }`}
                  >
                    {person.status === "suspended" ? "Suspended" : "Active"}
                  </span>

                {person.status === "suspended" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => reactivatePerson(person)}
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-btn border border-line bg-sand px-4 text-sm font-semibold text-ink hover:bg-chip disabled:opacity-60"
                  >
                    {busy ? "Saving…" : "Reactivate"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setSuspendTarget(person)}
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-btn border border-alert/30 bg-red-tint px-4 text-sm font-semibold text-alert disabled:opacity-60"
                  >
                    Suspend
                  </button>
                )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(suspendTarget)}
        title={`Suspend ${suspendTarget?.fullName ?? ""}?`}
        description="They will immediately see a full-screen suspension notice on their next page load."
        confirmLabel="Suspend account"
        onCancel={() => setSuspendTarget(null)}
        onConfirm={async (reason) => {
          if (!suspendTarget) return;
          const target = suspendTarget;
          setSuspendTarget(null);
          setBusyId(target.id);
          const res = await setUserStatusAction({
            userId: target.id,
            status: "suspended",
            reason,
          });
          setBusyId(null);
          if (!res.ok) {
            showNotice(res.error ?? "Could not suspend account.");
            return;
          }
          showNotice(`Suspended ${target.fullName} and logged decision.`);
          router.refresh();
        }}
      />
    </div>
  );
}
