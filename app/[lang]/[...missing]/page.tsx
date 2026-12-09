import { notFound } from "next/navigation";

/** Any URL no other route matches: show app/[lang]/not-found.tsx in the reader's language. */
export default function Missing() {
  notFound();
}
