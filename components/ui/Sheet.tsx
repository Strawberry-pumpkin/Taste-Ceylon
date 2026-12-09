"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { CloseIcon } from "@/components/layout/icons";
import { useMessages } from "@/lib/i18n/client";

type SheetProps = {
  open: boolean;
  /** Called when the person closes it (close button, Esc, tap outside). */
  onClose: () => void;
  title: string;
  /** Short line under the title. */
  description?: string;
  /** Always the full sheet height, so a list that filters does not make the sheet jump. */
  tall?: boolean;
  children: ReactNode;
};

/**
 * Phones: bottom sheet with a grab handle, max 80% of the screen. Desk: centred 480 px dialog.
 * Built on a modal <dialog>, which traps focus, closes on Esc and makes the page inert.
 */
export function Sheet({ open, onClose, title, description, tall, children }: SheetProps) {
  const closeLabel = useMessages().common.close;
  const ref = useRef<HTMLDialogElement>(null);
  const openRef = useRef(open);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    openRef.current = open;
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      // Only report closes the person made; closing because `open` went false is ours.
      onClose={() => openRef.current && onClose()}
      // A click whose target is the <dialog> itself landed on the backdrop.
      onClick={(event) => event.target === event.currentTarget && onClose()}
      // `sheet` (globals.css): slide-up / rise animation, backdrop scrim and page scroll lock.
      className="sheet m-0 mt-auto max-h-[80dvh] w-full max-w-none rounded-t-r3 border-0 bg-sand p-0 text-ink shadow-nav desk:m-auto desk:max-w-(--sheet-w) desk:rounded-r3"
    >
      <div className={`flex max-h-[80dvh] flex-col ${tall ? "h-(--sheet-max-h)" : ""}`}>
        <span
          aria-hidden="true"
          className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line desk:hidden"
        />
        <div className="flex shrink-0 items-center justify-between gap-4 px-gutter pt-3 pb-4 desk:pt-5">
          <h2 id={titleId} className="min-w-0 text-h2">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line text-ink transition-colors duration-150 hover:bg-chip active:bg-chip"
          >
            <CloseIcon className="size-6" />
          </button>
        </div>
        {description ? (
          <p id={descriptionId} className="-mt-2 shrink-0 px-gutter pb-3 text-sm text-mute">
            {description}
          </p>
        ) : null}
        <div className="min-h-0 overflow-y-auto overscroll-contain px-gutter pb-[calc(env(safe-area-inset-bottom)+var(--s5))]">
          {children}
        </div>
      </div>
    </dialog>
  );
}
