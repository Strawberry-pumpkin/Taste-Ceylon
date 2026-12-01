import { ImageResponse } from "next/og";

/**
 * App icons drawn from the Rasa mark (components/layout/icons.tsx > RasaMark): a white
 * serving cloche on leaf green. PNGs are rendered with next/og, so there are no icon files
 * to keep in sync. TODO: swap for designed logo files if the brand gets them.
 *
 * Colours mirror --leaf and --on-dark in app/globals.css (an image can't read CSS variables).
 */
const LEAF = "#1f4a2a";
const WHITE = "#ffffff";

export type IconShape =
  /** Leaf disc on transparent: browsers, desktop installs ("any" purpose). */
  | "disc"
  /** Full-bleed leaf square, cloche inside Android's 80% safe zone ("maskable"). */
  | "maskable"
  /** Full-bleed leaf square, larger cloche; iOS rounds the corners itself. */
  | "apple";

/** viewBox per shape: a wider box around the 36-unit mark makes the cloche smaller. */
const VIEW_BOX: Record<IconShape, string> = {
  disc: "0 0 36 36",
  maskable: "-7 -7 50 50",
  apple: "-5 -5 46 46",
};

export function renderAppIcon(size: number, shape: IconShape) {
  const square = shape !== "disc";
  return new ImageResponse(
    (
      <svg width={size} height={size} viewBox={VIEW_BOX[shape]}>
        {square ? (
          <rect x="-50" y="-50" width="140" height="140" fill={LEAF} />
        ) : (
          <circle cx="18" cy="18" r="18" fill={LEAF} />
        )}
        <path d="M9.5 21.5a8.5 8.5 0 0 1 17 0Z" fill={WHITE} />
        <rect x="8" y="22.5" width="20" height="2.4" rx="1.2" fill={WHITE} />
        <circle cx="18" cy="11.6" r="1.5" fill={WHITE} />
      </svg>
    ),
    { width: size, height: size },
  );
}
