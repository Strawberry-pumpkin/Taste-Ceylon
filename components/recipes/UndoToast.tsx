"use client";

import { useEffect } from "react";

type UndoToastProps = {
  message: string;
  /** Leave out for a plain notice (e.g. an error). */
  onUndo?: () => void;
  /** The undo button's text ("Undo"), in the interface language. */
  undoLabel?: string;
  /** Plain notices close themselves after this long. */
  onDismiss?: () => void;
  dismissAfterMs?: number;
};

/**
 * Dark bar above the TabBar on phones, bottom right on desk (same look as the admin undo bar).
 * Announced politely to screen readers.
 */
export function UndoToast({ message, onUndo, undoLabel, onDismiss, dismissAfterMs = 6000 }: UndoToastProps) {
  useEffect(() => {
    if (onUndo || !onDismiss) return;
    const timer = setTimeout(onDismiss, dismissAfterMs);
    return () => clearTimeout(timer);
  }, [onUndo, onDismiss, dismissAfterMs]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-gutter bottom-[calc(var(--tabbar-space)+--spacing(3))] z-40 flex min-h-13 items-center justify-between gap-3 rounded-r1 bg-ink py-2 pe-2 ps-4 text-on-dark shadow-nav desk:inset-x-auto desk:end-6 desk:bottom-6 desk:min-w-80"
    >
      <p className="min-w-0 truncate text-sm font-semibold">{message}</p>
      {onUndo ? (
        <button
          type="button"
          onClick={onUndo}
          className="inline-flex h-11 shrink-0 items-center rounded-r1 bg-card px-4 text-sm font-semibold text-ink hover:bg-chip"
        >
          {undoLabel}
        </button>
      ) : null}
    </div>
  );
}
