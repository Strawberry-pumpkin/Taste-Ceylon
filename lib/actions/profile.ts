"use server";

import { revalidatePage } from "@/lib/i18n/revalidate";
import { cookies } from "next/headers";
import { getActionMessages } from "@/lib/i18n/server";
import { auth } from "@/lib/services";
import {
  MOCK_CITY_COOKIE,
  MOCK_COOK_STATUS_COOKIE,
  MOCK_LANG_COOKIE,
  MOCK_NAME_COOKIE,
} from "@/lib/services/mock/constants";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const COOKIE_OPTS = {
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  maxAge: 60 * 60 * 24 * 7,
};

export async function updateProfileAction(input: {
  fullName: string;
  city: string;
  captionLang: string;
  avatarUrl?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const t = (await getActionMessages()).profile.errors;
  const session = await auth.getSession();
  if (!session) return { ok: false, error: t.signInRequired };
  if (!input.fullName.trim()) return { ok: false, error: t.nameEmpty };

  if (!isSupabaseConfigured()) {
    const store = await cookies();
    store.set(MOCK_NAME_COOKIE, input.fullName.trim(), COOKIE_OPTS);
    store.set(MOCK_CITY_COOKIE, input.city.trim(), COOKIE_OPTS);
    store.set(MOCK_LANG_COOKIE, input.captionLang, COOKIE_OPTS);
    revalidatePage("/profile");
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: t.unavailable };

  const updatePayload: Record<string, string | null> = {
    full_name: input.fullName.trim(),
    city: input.city.trim() || null,
    caption_lang: input.captionLang,
  };
  if (input.avatarUrl !== undefined) {
    updatePayload.avatar_url = input.avatarUrl;
  }

  const { error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", session.userId);

  if (error) return { ok: false, error: t.saveFailed };
  revalidatePage("/profile");
  return { ok: true };
}

export async function submitReportAction(input: {
  type: "chat" | "noshow" | "payment" | "translation" | "content" | "profile";
  summary: string;
}): Promise<{ ok: boolean; error?: string }> {
  const t = (await getActionMessages()).profile.errors;
  const session = await auth.getSession();
  if (!session) return { ok: false, error: t.signInRequired };
  if (!input.summary.trim()) return { ok: false, error: t.describeProblem };

  if (!isSupabaseConfigured()) {
    revalidatePage("/admin/cases");
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: t.unavailable };

  const { error } = await supabase.from("reports").insert({
    type: input.type,
    priority: "soon",
    source: "users",
    reporter_id: session.userId,
    summary: input.summary.trim(),
    suggested_action: "warn",
  });

  if (error) return { ok: false, error: t.reportFailed };
  revalidatePage("/admin/cases");
  return { ok: true };
}

export async function requestRefundAction(input: {
  bookingId: string;
  amountCents: number;
  reason: string;
  meetsPolicy: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await auth.getSession();
  if (!session) return { ok: false, error: "Sign in required." };
  if (!input.reason.trim()) return { ok: false, error: "Tell us why you are requesting a refund." };

  if (!isSupabaseConfigured()) {
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase unavailable." };

  const { error } = await supabase.from("refund_requests").insert({
    booking_id: input.bookingId,
    learner_id: session.userId,
    amount_cents: input.amountCents,
    reason: input.reason.trim(),
    meets_policy: input.meetsPolicy,
  });

  if (error) return { ok: false, error: "Could not submit refund request." };
  revalidatePage("/admin/refunds");
  return { ok: true };
}

export async function updateCookOnboardingAction(input: {
  bio: string;
  region: string;
  speciality: string;
  teachLangs: string[];
  idDocPath?: string | null;
  foodSafetyDocPath?: string | null;
  kitchenVideoPath?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await auth.getSession();
  if (!session || session.role !== "cook") return { ok: false, error: "Cook account required." };

  if (!isSupabaseConfigured()) {
    const store = await cookies();
    store.set(MOCK_COOK_STATUS_COOKIE, "pending", COOKIE_OPTS);
    revalidatePage("/studio");
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase unavailable." };

  const payload: Record<string, unknown> = {
    bio: input.bio.trim(),
    region: input.region.trim(),
    speciality: input.speciality.trim(),
    teach_langs: input.teachLangs.length ? input.teachLangs : ["si"],
  };
  if (input.idDocPath !== undefined) payload.id_doc_path = input.idDocPath;
  if (input.foodSafetyDocPath !== undefined) payload.food_safety_doc_path = input.foodSafetyDocPath;
  if (input.kitchenVideoPath !== undefined) payload.kitchen_video_path = input.kitchenVideoPath;

  const { error } = await supabase
    .from("cook_profiles")
    .update(payload)
    .eq("user_id", session.userId);

  if (error) return { ok: false, error: "Could not save cook profile." };
  revalidatePage("/studio");
  revalidatePage("/admin/cooks");
  return { ok: true };
}

export async function createClassAction(input: {
  title: string;
  description: string;
  priceUsd: number;
  spokenLang: string;
  startsAt: string;
  durationMinutes: number;
  submitForReview: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await auth.getSession();
  if (!session || session.role !== "cook") return { ok: false, error: "Cook account required." };
  if (!input.title.trim()) return { ok: false, error: "Class title is required." };

  if (!isSupabaseConfigured()) {
    revalidatePage("/studio");
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase unavailable." };

  const { error } = await supabase.from("classes").insert({
    cook_id: session.userId,
    title: input.title.trim(),
    description: input.description.trim(),
    price_cents: Math.max(0, Math.round(input.priceUsd * 100)),
    spoken_lang: input.spokenLang,
    starts_at: new Date(input.startsAt).toISOString(),
    duration_minutes: Math.max(30, input.durationMinutes),
    review_status: input.submitForReview ? "pending" : "draft",
  });

  if (error) return { ok: false, error: "Could not create class." };
  revalidatePage("/studio");
  revalidatePage("/admin/content");
  return { ok: true };
}
