import { Suspense } from "react";
import { StudioView } from "@/components/studio/StudioView";
import { CLASSES } from "@/content/classes";
import { auth } from "@/lib/services";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default function StudioPage() {
  return (
    <Suspense fallback={null}>
      <StudioContent />
    </Suspense>
  );
}

async function StudioContent() {
  const session = await auth.getSession();
  if (!session) return null;

  let cookProfile = {
    bio: "",
    region: "West",
    speciality: "",
    teachLangs: ["si"],
    idChecked: false,
    foodSafetyChecked: false,
    kitchenVideoChecked: false,
    trialDone: false,
    idDocPath: null as string | null,
    foodSafetyDocPath: null as string | null,
    kitchenVideoPath: null as string | null,
    reviewStatus: "pending" as "pending" | "approved" | "changes" | "rejected",
    reviewNote: null as string | null,
  };
  let classes: Array<{
    id: string;
    title: string;
    priceCents: number;
    startsAt: string;
    reviewStatus: string;
    fixNote: string | null;
    isLive: boolean;
  }> = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const [cpRes, classesRes] = await Promise.all([
        supabase
          .from("cook_profiles")
          .select(
            "bio, region, speciality, teach_langs, id_checked, food_safety_checked, kitchen_video_checked, trial_done, id_doc_path, food_safety_doc_path, kitchen_video_path, review_status, review_note",
          )
          .eq("user_id", session.userId)
          .maybeSingle(),
        supabase
          .from("classes")
          .select("id, title, price_cents, starts_at, review_status, fix_note, is_live")
          .eq("cook_id", session.userId)
          .order("starts_at", { ascending: true }),
      ]);

      if (cpRes.data) {
        cookProfile = {
          bio: cpRes.data.bio ?? "",
          region: cpRes.data.region ?? "West",
          speciality: cpRes.data.speciality ?? "",
          teachLangs: cpRes.data.teach_langs ?? ["si"],
          idChecked: cpRes.data.id_checked,
          foodSafetyChecked: cpRes.data.food_safety_checked,
          kitchenVideoChecked: cpRes.data.kitchen_video_checked,
          trialDone: cpRes.data.trial_done,
          idDocPath: cpRes.data.id_doc_path,
          foodSafetyDocPath: cpRes.data.food_safety_doc_path,
          kitchenVideoPath: cpRes.data.kitchen_video_path,
          reviewStatus: cpRes.data.review_status,
          reviewNote: cpRes.data.review_note,
        };
      }

      classes = (classesRes.data ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        priceCents: c.price_cents,
        startsAt: c.starts_at,
        reviewStatus: c.review_status,
        fixNote: c.fix_note,
        isLive: Boolean(c.is_live),
      }));
    }
  } else {
    classes = CLASSES.filter((c) => c.cookUserId === session.userId).map((c) => ({
      id: c.id,
      title: c.title,
      priceCents: c.priceUsd * 100,
      startsAt: c.nextSession,
      reviewStatus: "approved",
      fixNote: null,
      isLive: false,
    }));
  }

  return (
    <StudioView
      userId={session.userId}
      cookName={session.name}
      cookProfile={cookProfile}
      classes={classes}
      earningsUsd={0}
    />
  );
}
