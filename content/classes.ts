// Typed live-class data (later from the API).
// TODO(product): sample classes, cooks, ratings, lengths, prices and session times from the
// design. Replace with real data before launch.

export type LiveClass = {
  id: string;
  title: string;
  cook: { name: string; city: string };
  /** Photo under /public. */
  image: string;
  imageAlt: string;
  /** Average rating out of 5. */
  rating: number;
  durationMinutes: number;
  /** Class price in whole USD, before the service fee. */
  priceUsd: number;
  /** Next session start, ISO 8601 with offset. */
  nextSession: string;
};

export const CLASSES: readonly LiveClass[] = [
  {
    id: "kottu-night",
    title: "Kottu night: street-style chop",
    cook: { name: "Rizwan Hameed", city: "Colombo" },
    image: "/kottu.jpg",
    imageAlt: "Kottu roti with vegetables on a white plate",
    rating: 4.8,
    durationMinutes: 75,
    priceUsd: 24,
    nextSession: "2026-12-03T18:00:00+05:30",
  },
  {
    id: "kiribath-festival-sweets",
    title: "Kiribath & festival sweets",
    cook: { name: "Kanthi Wijesekara", city: "Kandy" },
    image: "/milkRice.jpg",
    imageAlt: "Diamond-cut milk rice with lunu miris",
    rating: 5.0,
    durationMinutes: 120,
    priceUsd: 32,
    nextSession: "2026-12-05T10:30:00+05:30",
  },
  {
    id: "hoppers-from-scratch",
    title: "Hoppers from scratch",
    cook: { name: "Tharshan Sivakumar", city: "Jaffna" },
    image: "/hoppers.jpg",
    imageAlt: "Egg hoppers with sambol",
    rating: 4.9,
    durationMinutes: 120,
    priceUsd: 30,
    nextSession: "2026-12-06T08:00:00+05:30",
  },
];

/** Home "Live classes this week". TODO: query the API for sessions in the coming 7 days. */
export function getThisWeeksClasses(limit = 3): readonly LiveClass[] {
  return CLASSES.slice(0, limit);
}
