import type { DishRecognition } from "./dish-recognizer";

/** One saved scan. Kept for 30 days (CLAUDE.md > Services: scans are deleted after 30 days). */
export interface ScanRecord {
  id: string;
  /** ISO 8601 */
  scannedAt: string;
  /** The person's own photo, as a small thumbnail URL. */
  photoUrl: string;
  result: DishRecognition;
}

export const SCAN_RETENTION_DAYS = 30;

/**
 * The signed-in person's scan history. Async so a Supabase implementation (table + storage
 * bucket) can replace the mock without changing callers.
 */
export interface ScanHistory {
  /** Newest first; never includes scans older than SCAN_RETENTION_DAYS. */
  list(): Promise<ScanRecord[]>;
  /** Stores the photo and result; resolves with the saved record. */
  add(input: { photo: Blob; result: DishRecognition }): Promise<ScanRecord>;
  remove(id: string): Promise<void>;
  /** Called after any change (this tab or another). Returns an unsubscribe function. */
  subscribe(onChange: () => void): () => void;
}
