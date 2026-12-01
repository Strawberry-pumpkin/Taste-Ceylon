"use client";

import { useSyncExternalStore } from "react";

/** Chrome/Edge/Android's install event (not in the DOM typings yet). */
type BeforeInstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * How this device can install Rasa:
 * - "prompt": the browser gave us an install prompt (Chrome, Edge, Android).
 * - "ios": iPhone/iPad, where installing is Share > Add to Home Screen (no prompt API).
 * - null: already installed, or a browser that can't install (then the menu hides the row).
 */
export type InstallMode = "prompt" | "ios" | null;

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
let started = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

/** Call once, as early as possible (PwaSetup): the browser fires the event only once. */
export function startInstallCapture() {
  if (started) return;
  started = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // we offer install from the Menu instead of the mini-infobar
    deferred = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    emit();
  });
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIOS() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support tells them apart.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function getMode(): InstallMode {
  if (installed || isStandalone()) return null;
  if (deferred) return "prompt";
  return isIOS() ? "ios" : null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, getMode, () => null);
}

/** Shows the browser's install dialog. Only valid when the mode is "prompt". */
export async function promptInstall() {
  const event = deferred;
  if (!event) return;
  deferred = null; // a prompt can be shown only once
  emit();
  await event.prompt();
  await event.userChoice;
}
