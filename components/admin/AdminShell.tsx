"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { RasaMark } from "@/components/layout/icons";
import { signOutAction } from "@/lib/actions/auth";
import {
  decideCaseAction,
  decideContentAction,
  decideCookAction,
  decideRefundAction,
  setUserStatusAction,
} from "@/lib/actions/admin";
import type {
  AdminCounts,
  AdminSectionId,
  CaseDecision,
  ContentDecision,
  CookDecision,
  RefundDecision,
  UndoItem,
} from "@/lib/admin/types";

type AdminNavItem = {
  id: AdminSectionId;
  href: string;
  label: string;
  group: "To decide" | "Keep an eye on" | "Look up";
  countKey?: keyof AdminCounts;
};

const NAV_ITEMS: readonly AdminNavItem[] = [
  { id: "home", href: "/admin", label: "Home", group: "To decide" },
  { id: "cases", href: "/admin/cases", label: "Cases to review", group: "To decide", countKey: "cases" },
  { id: "cooks", href: "/admin/cooks", label: "New cooks", group: "To decide", countKey: "cooks" },
  { id: "content", href: "/admin/content", label: "Classes & recipes", group: "To decide", countKey: "content" },
  { id: "refunds", href: "/admin/refunds", label: "Refunds", group: "To decide", countKey: "refunds" },
  { id: "live", href: "/admin/live", label: "Live now", group: "Keep an eye on", countKey: "live" },
  { id: "people", href: "/admin/people", label: "People", group: "Look up" },
  { id: "log", href: "/admin/log", label: "Activity log", group: "Look up" },
];

const GROUPS = ["To decide", "Keep an eye on", "Look up"] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type AdminFeedbackContextValue = {
  triggerUndo: (item: UndoItem) => void;
  showNotice: (message: string) => void;
};

const AdminFeedbackContext = createContext<AdminFeedbackContextValue>({
  triggerUndo: () => {},
  showNotice: () => {},
});

export function useAdminFeedback() {
  return useContext(AdminFeedbackContext);
}

type AdminShellProps = {
  current: AdminSectionId;
  counts: AdminCounts;
  staffName: string;
  staffRole: string;
  children: ReactNode;
};

export function AdminShell({
  current,
  counts,
  staffName,
  staffRole,
  children,
}: AdminShellProps) {
  const router = useRouter();
  const [undoItem, setUndoItem] = useState<UndoItem | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(8);
  const [undoBusy, setUndoBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const triggerUndo = useCallback((item: UndoItem) => {
    setUndoItem(item);
    setSecondsLeft(8);
    setNotice(null);
  }, []);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  useEffect(() => {
    if (!undoItem) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setUndoItem(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [undoItem]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function handleUndo() {
    if (!undoItem || undoBusy) return;
    setUndoBusy(true);
    if (undoItem.kind === "case") {
      await decideCaseAction({
        id: undoItem.targetId,
        decision: undoItem.decision as CaseDecision,
        reason: undoItem.reason,
        note: undoItem.note,
        undo: true,
      });
    } else if (undoItem.kind === "cook") {
      await decideCookAction({
        userId: undoItem.targetId,
        decision: undoItem.decision as CookDecision,
        reason: undoItem.reason,
        undo: true,
      });
    } else if (undoItem.kind === "content") {
      await decideContentAction({
        classId: undoItem.targetId,
        decision: undoItem.decision as ContentDecision,
        fixNote: undoItem.reason,
        undo: true,
      });
    } else if (undoItem.kind === "refund") {
      await decideRefundAction({
        id: undoItem.targetId,
        decision: undoItem.decision as RefundDecision,
        reason: undoItem.reason,
        undo: true,
      });
    } else if (undoItem.kind === "user") {
      await setUserStatusAction({
        userId: undoItem.targetId,
        status: undoItem.decision as "active" | "suspended",
        reason: undoItem.reason,
        undo: true,
      });
    }
    setUndoBusy(false);
    setUndoItem(null);
    setNotice("Action undone and recorded in Activity log.");
    router.refresh();
  }

  const initials = getInitials(staffName);

  return (
    <AdminFeedbackContext.Provider value={{ triggerUndo, showNotice }}>
      <div className="flex min-h-dvh flex-1 flex-col bg-sand">
        {/* Desktop floating pill TopNav matching reference */}
        <header className="sticky top-4 z-30 mx-auto hidden w-full max-w-content px-gutter desk:block">
          <div className="glass-nav shadow-nav flex h-16 items-center justify-between gap-4 rounded-full border border-line px-4">
            <div className="flex items-center gap-3">
              <Link href="/admin" className="inline-flex items-center gap-2 rounded-full">
                <RasaMark className="size-8" />
                <span className="text-h2 text-ink">Rasa</span>
              </Link>
              <span className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-sm font-semibold text-on-dark">
                Admin console
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm capitalize text-mute">
                {staffName} · {staffRole}
              </span>
              <Link
                href="/"
                className="inline-flex h-10 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
              >
                Exit admin
              </Link>
              <form action={async () => { await signOutAction("/staff/login"); }}>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
                >
                  Sign out
                </button>
              </form>
              <span
                aria-hidden="true"
                className="inline-flex size-10 items-center justify-center rounded-full bg-avatar text-sm font-semibold text-ink"
              >
                {initials}
              </span>
            </div>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-content flex-1 flex-col desk:flex-row desk:gap-6 desk:px-gutter desk:pt-8">
          {/* Desktop grouped 248 px sidebar */}
          <aside className="hidden w-[248px] shrink-0 flex-col py-2 desk:flex">
            <nav aria-label="Admin sections" className="flex-1 space-y-5">
              {NAV_ITEMS.filter((item) => item.id === "home").map((item) => {
                const active = item.id === current;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-11 items-center gap-2 rounded-r1 px-3 text-sm font-semibold transition-colors duration-150 ${
                      active
                        ? "border border-line bg-card text-ink shadow-card"
                        : "text-ink hover:bg-chip"
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}

              {GROUPS.map((group) => (
                <div key={group}>
                  <p className="px-3 text-cap font-semibold text-mute">{group}</p>
                  <ul className="mt-1.5 space-y-1">
                    {NAV_ITEMS.filter((item) => item.group === group && item.id !== "home").map((item) => {
                      const active = item.id === current;
                      const count = item.countKey ? counts[item.countKey] : 0;
                      return (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={`flex h-11 items-center justify-between gap-2 rounded-r1 px-3 text-sm font-semibold transition-colors duration-150 ${
                              active
                                ? "border border-line bg-card text-ink shadow-card"
                                : "text-ink hover:bg-chip"
                            }`}
                          >
                            <span className="truncate">{item.label}</span>
                            {item.countKey && count > 0 ? (
                              <span className="inline-flex min-w-6 items-center justify-center rounded-tag bg-cinnamon px-2 py-0.5 text-cap font-semibold tabular-nums text-on-dark">
                                {count}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>

            <div className="mt-6 flex items-center gap-3 border-t border-line px-2 pt-4">
              <span
                aria-hidden="true"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-avatar text-sm font-semibold text-ink"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{staffName}</p>
                <p className="truncate text-cap capitalize text-mute">{staffRole}</p>
              </div>
            </div>
          </aside>

        {/* Mobile header + horizontal section chips */}
        <header className="glass-header sticky top-0 z-30 border-b border-line px-gutter pb-3 pt-[calc(env(safe-area-inset-top)+12px)] desk:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <RasaMark className="size-8 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-h2 text-ink">Rasa Admin</p>
                <p className="truncate text-cap capitalize text-mute">
                  {staffName} · {staffRole}
                </p>
              </div>
            </div>
            <form action={async () => { await signOutAction("/staff/login"); }}>
              <button
                type="submit"
                className="inline-flex h-11 items-center rounded-full border border-line bg-card px-3.5 text-sm font-semibold text-ink"
              >
                Sign out
              </button>
            </form>
          </div>

          <nav aria-label="Admin sections" className="-mx-gutter mt-3">
            <ul className="flex snap-x snap-mandatory scroll-px-gutter gap-2 overflow-x-auto px-gutter scrollbar-none">
              {NAV_ITEMS.map((item) => {
                const active = item.id === current;
                const count = item.countKey ? counts[item.countKey] : 0;
                return (
                  <li key={item.id} className="shrink-0 snap-start">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex h-9.5 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-semibold ${
                        active
                          ? "border-ink bg-ink text-on-dark"
                          : "border-line bg-card text-ink"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.countKey && count > 0 ? (
                        <span
                          className={`rounded-full px-1.5 text-cap tabular-nums ${
                            active ? "bg-card text-ink" : "bg-chip text-ink"
                          }`}
                        >
                          {count}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </header>

        {/* Main content */}
        <main className="w-full min-w-0 flex-1 px-gutter py-6 desk:px-0 desk:py-2">
          {children}
        </main>
        </div>

        {/* 8-second Undo bar */}
        {undoItem ? (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 left-4 right-4 z-50 flex items-center justify-between gap-3 rounded-r1 bg-ink px-4 py-3 text-on-dark shadow-nav desk:bottom-6 desk:left-auto desk:right-6 desk:min-w-80"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{undoItem.label}</p>
              <p className="text-cap text-on-dark-mute tabular-nums">
                Undo available for {secondsLeft}s
              </p>
            </div>
            <button
              type="button"
              disabled={undoBusy}
              onClick={handleUndo}
              className="inline-flex h-10 shrink-0 items-center rounded-r1 bg-card px-4 text-sm font-semibold text-ink hover:bg-chip disabled:opacity-60"
            >
              {undoBusy ? "Undoing…" : "Undo"}
            </button>
          </div>
        ) : notice ? (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 left-4 right-4 z-50 rounded-r1 bg-ink px-4 py-3 text-sm font-semibold text-on-dark shadow-nav desk:bottom-6 desk:left-auto desk:right-6"
          >
            {notice}
          </div>
        ) : null}
      </div>
    </AdminFeedbackContext.Provider>
  );
}
