import "server-only";
import { getClass, type LiveClass } from "@/content/classes";
import type { SpokenLanguageCode } from "@/content/languages";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

const SPOKEN: readonly string[] = ["si", "ta", "en"];

/**
 * A class for the live screens. Sample classes come from content (slug ids); with Supabase set
 * up, a class id that is a UUID is read from the `classes` table (RLS: published classes, or
 * your own).
 */
export async function getLiveClass(id: string): Promise<LiveClass | undefined> {
  const sample = getClass(id);
  if (sample) return sample;
  if (!isUuid(id) || !isSupabaseConfigured()) return undefined;

  const supabase = await createServerSupabaseClient();
  if (!supabase) return undefined;

  const { data } = await supabase
    .from("classes")
    .select(
      "id, cook_id, title, spoken_lang, starts_at, duration_minutes, price_cents, image_url, profiles(full_name, city)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return undefined;

  const cook = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
  return {
    id: data.id,
    title: data.title,
    cook: { name: cook?.full_name ?? "Your cook", city: cook?.city ?? "" },
    cookUserId: data.cook_id,
    spokenLanguage: (SPOKEN.includes(data.spoken_lang) ? data.spoken_lang : "si") as SpokenLanguageCode,
    image: data.image_url ?? "/live.jpg",
    imageAlt: data.title,
    rating: 0, // TODO(product): classes have no rating column yet; the live screens do not show it
    durationMinutes: data.duration_minutes,
    priceUsd: data.price_cents / 100,
    nextSession: data.starts_at,
    dishSlugs: [],
  };
}
