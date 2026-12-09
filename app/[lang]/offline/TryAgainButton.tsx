"use client";

/** Reloads the page the person was trying to open (the URL stays the same offline). */
export function TryAgainButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="inline-flex h-13 items-center justify-center rounded-btn bg-leaf px-4 text-base font-semibold text-on-dark transition-colors duration-150 hover:bg-leaf-deep active:bg-leaf-deep"
    >
      {label}
    </button>
  );
}
