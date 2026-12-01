"use client";

import { useEffect, useRef, useState } from "react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  initialReason?: string;
  reasonRequired?: boolean;
  reasonPlaceholder?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
};

/**
 * Accessible confirm dialog (Esc closes, bottom-sheet on phones, centered 480 px dialog on desk).
 * Used for high-impact admin actions: suspend, reject, end class, decline.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  initialReason = "",
  reasonRequired = true,
  reasonPlaceholder = "Write a clear reason for the audit log and user notice…",
  danger = true,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <ConfirmDialogBody
      key={`${title}-${initialReason}`}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      initialReason={initialReason}
      reasonRequired={reasonRequired}
      reasonPlaceholder={reasonPlaceholder}
      danger={danger}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

function ConfirmDialogBody({
  title,
  description,
  confirmLabel,
  initialReason,
  reasonRequired,
  reasonPlaceholder,
  danger,
  onCancel,
  onConfirm,
}: Omit<ConfirmDialogProps, "open"> & { initialReason: string; reasonRequired: boolean; reasonPlaceholder: string; danger: boolean }) {
  const [reason, setReason] = useState(initialReason);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  async function handleConfirm() {
    if (reasonRequired && !reason.trim()) {
      setError("A reason is required before continuing.");
      textareaRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    await onConfirm(reason.trim());
    setBusy(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 desk:items-center desk:p-4"
    >
      <div className="w-full max-w-[480px] rounded-t-r3 border border-line bg-card p-5 pb-[calc(var(--s5)+env(safe-area-inset-bottom))] shadow-nav desk:rounded-r3 desk:p-6">
        <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-line desk:hidden" />
        <h2 id="confirm-dialog-title" className="text-h2 text-ink">
          {title}
        </h2>
        <p className="mt-1.5 text-sm text-mute">{description}</p>

        <div className="mt-4">
          <label htmlFor="confirm-reason" className="block text-sm font-semibold text-ink">
            Reason {reasonRequired ? <span className="text-alert">*</span> : null}
          </label>
          <textarea
            ref={textareaRef}
            id="confirm-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={reasonPlaceholder}
            className="mt-1.5 w-full rounded-r1 border border-line bg-sand p-3 text-base text-ink placeholder:text-mute"
          />
          {error ? (
            <p role="alert" className="mt-1.5 text-sm font-semibold text-alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2.5 desk:flex-row desk:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="inline-flex h-11 items-center justify-center rounded-btn border border-line bg-card px-5 text-base font-semibold text-ink hover:bg-chip disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className={`inline-flex h-11 items-center justify-center rounded-btn px-5 text-base font-semibold text-on-dark transition-colors disabled:opacity-60 ${
              danger ? "bg-alert hover:opacity-90" : "bg-leaf hover:bg-leaf-deep"
            }`}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
