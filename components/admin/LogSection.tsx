"use client";

import { useMemo, useState } from "react";
import type { AdminActionLog } from "@/lib/admin/types";

export function LogSection({ actions }: { actions: AdminActionLog[] }) {
  const [actorFilter, setActorFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");

  const actors = useMemo(
    () => Array.from(new Set(actions.map((a) => a.actorName))).sort(),
    [actions],
  );
  const actionTypes = useMemo(
    () => Array.from(new Set(actions.map((a) => a.action))).sort(),
    [actions],
  );

  const filtered = useMemo(
    () =>
      actions.filter(
        (a) =>
          (actorFilter === "all" || a.actorName === actorFilter) &&
          (actionFilter === "all" || a.action === actionFilter),
      ),
    [actions, actorFilter, actionFilter],
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h1 text-ink desk:text-h1-desk">Activity log</h1>
        <p className="mt-1 text-base text-mute">
          Insert-only audit trail (50 per page, newest first). Undone decisions keep their original row.
        </p>
      </div>

      {/* Filters by person and action */}
      <div className="grid grid-cols-1 gap-3 desk:grid-cols-2">
        <div>
          <label htmlFor="log-actor" className="block text-sm font-semibold text-ink">
            Filter by staff member
          </label>
          <select
            id="log-actor"
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="mt-1 h-12 w-full rounded-r1 border border-line bg-card px-3 text-base text-ink"
          >
            <option value="all">All staff members</option>
            {actors.map((actor) => (
              <option key={actor} value={actor}>
                {actor}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="log-action" className="block text-sm font-semibold text-ink">
            Filter by action
          </label>
          <select
            id="log-action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="mt-1 h-12 w-full rounded-r1 border border-line bg-card px-3 text-base text-ink"
          >
            <option value="all">All actions</option>
            {actionTypes.map((act) => (
              <option key={act} value={act}>
                {act.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="shadow-card rounded-r2 border border-line bg-card p-6 text-center">
          <p className="text-h2 text-ink">No matching log entries</p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {filtered.map((entry) => (
            <li
              key={entry.id}
              className="shadow-card rounded-r2 border border-line bg-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-ink">{entry.actorName}</span>
                  <span className="inline-flex h-6 items-center rounded-tag bg-chip px-2 text-cap font-semibold text-ink">
                    {entry.action.replaceAll("_", " ")}
                  </span>
                  {entry.undoneAt ? (
                    <span className="inline-flex h-6 items-center rounded-tag bg-amber-tint px-2 text-cap font-semibold text-amber">
                      Undone
                    </span>
                  ) : null}
                </div>
                <time dateTime={entry.createdAt} className="text-cap text-mute">
                  {new Date(entry.createdAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </div>
              <p className="mt-1.5 text-base text-ink">{entry.reason}</p>
              {entry.note ? <p className="mt-1 text-sm text-mute">Note: {entry.note}</p> : null}
              <p className="mt-1 text-cap text-mute">
                Target: {entry.targetType} ({entry.targetId})
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
