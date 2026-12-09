/**
 * Hands a photo from the phone TabBar's Scan button to the scan page. The TabBar opens the
 * camera directly; the photo waits here (in memory, never stored) until DishScanner takes it.
 * Client-side navigation keeps this module alive, so nothing is serialised.
 */

let pending: Blob | null = null;
const listeners = new Set<() => void>();

/** Called by the TabBar once the camera returns a photo. */
export function setPendingScan(photo: Blob) {
  pending = photo;
  listeners.forEach((listener) => listener());
}

/** Returns the waiting photo, if any, and clears it so it is scanned only once. */
export function takePendingScan(): Blob | null {
  const photo = pending;
  pending = null;
  return photo;
}

/**
 * Calls `listener` whenever a photo arrives, and straight away if one is already waiting (the
 * camera returned before the scan page opened). Returns an unsubscribe.
 */
export function onPendingScan(listener: () => void) {
  listeners.add(listener);
  if (pending) listener();
  return () => {
    listeners.delete(listener);
  };
}
