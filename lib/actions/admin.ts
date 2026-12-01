"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/services";
import { isStaff } from "@/lib/services/auth";
import type {
  CaseDecision,
  ContentDecision,
  CookDecision,
  RefundDecision,
} from "@/lib/admin/types";
import {
  mockDecideCase,
  mockDecideContent,
  mockDecideCook,
  mockDecideRefund,
  mockLogLiveAction,
  mockSetUserStatus,
} from "@/lib/services/mock/admin-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

async function requireStaffActor() {
  const session = await auth.getSession();
  if (!session || !isStaff(session.role) || session.aal !== "aal2") {
    throw new Error("Staff two-step authentication required.");
  }
  return session;
}

function revalidateAdmin() {
  revalidatePath("/admin");
  revalidatePath("/admin/cases");
  revalidatePath("/admin/cooks");
  revalidatePath("/admin/content");
  revalidatePath("/admin/refunds");
  revalidatePath("/admin/live");
  revalidatePath("/admin/people");
  revalidatePath("/admin/log");
}

export async function decideCaseAction(input: {
  id: string;
  decision: CaseDecision;
  reason: string;
  note?: string;
  undo?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireStaffActor();
  if (!input.reason.trim()) return { ok: false, error: "Reason cannot be empty." };

  if (!isSupabaseConfigured()) {
    mockDecideCase(
      { id: session.userId, name: session.name },
      input.id,
      input.decision,
      input.reason.trim(),
      input.note?.trim() || null,
      Boolean(input.undo),
    );
    revalidateAdmin();
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not connected." };

  const { error } = await supabase.rpc("decide_case", {
    p_id: input.id,
    p_decision: input.decision,
    p_reason: input.reason.trim(),
    p_note: input.note?.trim() || null,
    p_undo: Boolean(input.undo),
  });
  if (error) return { ok: false, error: error.message };

  revalidateAdmin();
  return { ok: true };
}

export async function decideCookAction(input: {
  userId: string;
  decision: CookDecision;
  reason: string;
  undo?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireStaffActor();
  if (!input.reason.trim()) return { ok: false, error: "Reason cannot be empty." };

  if (!isSupabaseConfigured()) {
    mockDecideCook(
      { id: session.userId, name: session.name },
      input.userId,
      input.decision,
      input.reason.trim(),
      Boolean(input.undo),
    );
    revalidateAdmin();
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not connected." };

  const { error } = await supabase.rpc("decide_cook", {
    p_user_id: input.userId,
    p_decision: input.decision,
    p_reason: input.reason.trim(),
    p_undo: Boolean(input.undo),
  });
  if (error) return { ok: false, error: error.message };

  revalidateAdmin();
  return { ok: true };
}

export async function decideContentAction(input: {
  classId: string;
  decision: ContentDecision;
  fixNote: string;
  undo?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireStaffActor();
  if (input.decision === "send_back" && !input.fixNote.trim()) {
    return { ok: false, error: "Write a fix note before sending back." };
  }

  if (!isSupabaseConfigured()) {
    mockDecideContent(
      { id: session.userId, name: session.name },
      input.classId,
      input.decision,
      input.fixNote.trim(),
      Boolean(input.undo),
    );
    revalidateAdmin();
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not connected." };

  const { error } = await supabase.rpc("decide_content", {
    p_class_id: input.classId,
    p_decision: input.decision,
    p_fix_note: input.fixNote.trim(),
    p_undo: Boolean(input.undo),
  });
  if (error) return { ok: false, error: error.message };

  revalidateAdmin();
  return { ok: true };
}

export async function decideRefundAction(input: {
  id: string;
  decision: RefundDecision;
  reason: string;
  undo?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireStaffActor();
  if (!input.reason.trim()) return { ok: false, error: "Reason cannot be empty." };

  if (!isSupabaseConfigured()) {
    mockDecideRefund(
      { id: session.userId, name: session.name },
      input.id,
      input.decision,
      input.reason.trim(),
      Boolean(input.undo),
    );
    revalidateAdmin();
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not connected." };

  const { error } = await supabase.rpc("decide_refund", {
    p_id: input.id,
    p_decision: input.decision,
    p_reason: input.reason.trim(),
    p_undo: Boolean(input.undo),
  });
  if (error) return { ok: false, error: error.message };

  revalidateAdmin();
  return { ok: true };
}

export async function approvePolicyRefundsAction(ids: string[]): Promise<{ ok: boolean; count: number; error?: string }> {
  const session = await requireStaffActor();
  const reason = "Auto-approved: meets 24-hour refund policy.";

  if (!isSupabaseConfigured()) {
    for (const id of ids) {
      mockDecideRefund({ id: session.userId, name: session.name }, id, "approve", reason, false);
    }
    revalidateAdmin();
    return { ok: true, count: ids.length };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, count: 0, error: "Supabase not connected." };

  let approved = 0;
  for (const id of ids) {
    const { error } = await supabase.rpc("decide_refund", {
      p_id: id,
      p_decision: "approve",
      p_reason: reason,
      p_undo: false,
    });
    if (!error) approved++;
  }
  revalidateAdmin();
  return { ok: true, count: approved };
}

export async function setUserStatusAction(input: {
  userId: string;
  status: "active" | "suspended";
  reason: string;
  undo?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireStaffActor();
  if (!input.reason.trim()) return { ok: false, error: "Reason cannot be empty." };

  if (!isSupabaseConfigured()) {
    mockSetUserStatus(
      { id: session.userId, name: session.name },
      input.userId,
      input.status,
      input.reason.trim(),
      Boolean(input.undo),
    );
    revalidateAdmin();
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not connected." };

  const { error } = await supabase.rpc("set_user_status", {
    p_user_id: input.userId,
    p_status: input.status,
    p_reason: input.reason.trim(),
    p_undo: Boolean(input.undo),
  });
  if (error) return { ok: false, error: error.message };

  revalidateAdmin();
  return { ok: true };
}

export async function liveModerationAction(input: {
  classId: string;
  action: "remove_participant" | "end_class" | "message_cook";
  reason: string;
  targetUserId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireStaffActor();
  if (!input.reason.trim()) return { ok: false, error: "Reason cannot be empty." };

  if (!isSupabaseConfigured()) {
    mockLogLiveAction(
      { id: session.userId, name: session.name },
      input.classId,
      input.action,
      input.reason.trim(),
      input.targetUserId,
    );
    revalidateAdmin();
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase not connected." };

  const { error } = await supabase.rpc("admin_log_live_action", {
    p_class_id: input.classId,
    p_action: input.action,
    p_reason: input.reason.trim(),
    p_target_user_id: input.targetUserId ?? null,
  });
  if (error) return { ok: false, error: error.message };

  revalidateAdmin();
  return { ok: true };
}
