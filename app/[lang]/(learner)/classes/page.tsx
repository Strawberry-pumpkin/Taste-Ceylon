import { Suspense } from "react";
import { ClassRowCard } from "@/components/ClassRowCard";
import { PageShell } from "@/components/layout/PageShell";
import { CLASSES, type LiveClass } from "@/content/classes";
import type { SpokenLanguageCode } from "@/content/languages";
import { getMessages } from "@/lib/i18n/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const SPOKEN: readonly string[] = ["si", "ta", "en"];

export default async function LiveClassesPage() {
  const t = await getMessages();
  return (
    <PageShell title={t.pages.liveClasses}>
      <div className="space-y-6 pb-[calc(var(--tabbar-space)+var(--s4))] desk:pb-12">
        <p className="text-base text-mute">{t.pages.liveClassesIntro}</p>
        <Suspense fallback={null}>
          <ClassList />
        </Suspense>
      </div>
    </PageShell>
  );
}

async function ClassList() {
  let items: readonly LiveClass[] = CLASSES;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("classes")
        .select(
          "id, cook_id, title, spoken_lang, starts_at, duration_minutes, price_cents, image_url, profiles(full_name, city)",
        )
        .eq("review_status", "published")
        .order("starts_at", { ascending: true });

      if (data && data.length > 0) {
        items = data.map((row) => {
          const cook = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
          return {
            id: row.id,
            title: row.title,
            cook: { name: cook?.full_name ?? "Rasa cook", city: cook?.city ?? "" },
            cookUserId: row.cook_id,
            spokenLanguage: (SPOKEN.includes(row.spoken_lang)
              ? row.spoken_lang
              : "si") as SpokenLanguageCode,
            image: row.image_url ?? "/live.jpg",
            imageAlt: row.title,
            rating: 0,
            durationMinutes: row.duration_minutes,
            priceUsd: row.price_cents / 100,
            nextSession: row.starts_at,
            dishSlugs: [],
          };
        });
      }
    }
  }

  return (
    <ul className="grid gap-4 desk:grid-cols-2">
      {items.map((c) => (
        <li key={c.id} className="min-w-0">
          <ClassRowCard liveClass={c} />
        </li>
      ))}
    </ul>
  );
}
