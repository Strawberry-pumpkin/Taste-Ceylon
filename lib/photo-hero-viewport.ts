import type { Viewport } from "next";

/**
 * For pages whose photo hero runs to the top (Home, Recipe, About): tints the browser's
 * status-bar area dark (mirrors --live-bg) instead of sand, so it reads as part of the photo.
 * Merged with the root layout's viewport, so viewport-fit=cover is kept.
 */
export const PHOTO_HERO_VIEWPORT: Viewport = { themeColor: "#0d150f" };
