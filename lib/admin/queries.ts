import "server-only";
import {
  maskEmail,
  type AdminActionLog,
  type AdminCase,
  type AdminCookApplication,
  type AdminCookCasesGroup,
  type AdminCounts,
  type AdminLiveClass,
  type AdminPendingClass,
  type AdminPerson,
  type AdminRefundRequest,
  type CaseDecision,
} from "@/lib/admin/types";
import { getMockAdminCounts, getMockAdminStore } from "@/lib/services/mock/admin-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const PRIORITY_ORDER = { urgent: 0, soon: 1, later: 2 } as const;

const SUGGESTED_REASON_BY_ACTION: Record<CaseDecision, string> = {
  dismiss: "Reviewed report; no policy issue found.",
  warn: "Sent written warning to keep classes respectful and accurate.",
  remove_content: "Sent class back until listing details and allergens are fixed.",
  refund: "Issued refund due to missed or disrupted class.",
  suspend: "Suspended account due to safety or policy violation.",
};

export async function getAdminCounts(): Promise<AdminCounts> {
  if (!isSupabaseConfigured()) return getMockAdminCounts();

  const supabase = await createServerSupabaseClient();
  if (!supabase) return getMockAdminCounts();

  const [casesRes, cooksRes, classesRes, refundsRes, liveRes] = await Promise.all([
    supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase
      .from("cook_profiles")
      .select("user_id", { count: "exact", head: true })
      .eq("review_status", "pending"),
    supabase
      .from("classes")
      .select("id", { count: "exact", head: true })
      .eq("review_status", "pending"),
    supabase
      .from("refund_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase.from("classes").select("id", { count: "exact", head: true }),
  ]);

  return {
    cases: casesRes.count ?? 0,
    cooks: cooksRes.count ?? 0,
    content: classesRes.count ?? 0,
    refunds: refundsRes.count ?? 0,
    live: liveRes.count ?? 0,
  };
}

export async function getAdminOpenCases(): Promise<AdminCase[]> {
  if (!isSupabaseConfigured()) {
    const store = getMockAdminStore();
    return [...store.cases]
      .filter((c) => c.status === "open")
      .sort(
        (a, b) =>
          PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
          b.createdAt.localeCompare(a.createdAt),
      );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data: reports } = await supabase
    .from("reports")
    .select(
      "id, type, priority, source, report_count, reporter_id, subject_user_id, class_id, summary, evidence, suggested_action, status, created_at",
    )
    .eq("status", "open")
    .order("created_at", { ascending: false });

  if (!reports?.length) return [];

  const userIds = Array.from(
    new Set(
      reports
        .flatMap((r) => [r.reporter_id, r.subject_user_id])
        .filter((v): v is string => Boolean(v)),
    ),
  );
  const classIds = Array.from(
    new Set(reports.map((r) => r.class_id).filter((v): v is string => Boolean(v))),
  );

  const [profilesRes, classesRes] = await Promise.all([
    userIds.length
      ? supabase.from("profiles").select("id, full_name").in("id", userIds)
      : Promise.resolve({ data: [] as Array<{ id: string; full_name: string }> }),
    classIds.length
      ? supabase.from("classes").select("id, title").in("id", classIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
  ]);

  const nameMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p.full_name]));
  const classMap = new Map((classesRes.data ?? []).map((c) => [c.id, c.title]));

  return reports
    .map((r): AdminCase => {
      const suggested = (r.suggested_action as CaseDecision) || "warn";
      const subjectName = r.subject_user_id ? nameMap.get(r.subject_user_id) || "Member" : "Account";
      return {
        id: r.id,
        type: r.type,
        priority: r.priority,
        source: r.source,
        reportCount: r.report_count,
        reporterName: r.reporter_id ? nameMap.get(r.reporter_id) ?? null : null,
        subjectUserId: r.subject_user_id,
        subjectName,
        subjectMaskedEmail: maskEmail(`${subjectName.toLowerCase().replace(/\s+/g, ".")}@rasa`),
        classId: r.class_id,
        classTitle: r.class_id ? classMap.get(r.class_id) ?? null : null,
        summary: r.summary,
        evidence: (r.evidence as Record<string, string | number | boolean>) ?? {},
        suggestedAction: suggested,
        suggestedReason: SUGGESTED_REASON_BY_ACTION[suggested],
        status: r.status,
        createdAt: r.created_at,
      };
    })
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
}

function sortCasesByPriority(list: AdminCase[]): AdminCase[] {
  return [...list].sort(
    (a, b) =>
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
      b.createdAt.localeCompare(a.createdAt),
  );
}

function sortCookCaseGroups(groups: AdminCookCasesGroup[]): AdminCookCasesGroup[] {
  return [...groups].sort((a, b) => {
    const aPri = a.openCases[0] ? PRIORITY_ORDER[a.openCases[0].priority] : 99;
    const bPri = b.openCases[0] ? PRIORITY_ORDER[b.openCases[0].priority] : 99;
    if (aPri !== bPri) return aPri - bPri;
    if (b.openCases.length !== a.openCases.length) {
      return b.openCases.length - a.openCases.length;
    }
    return a.subjectName.localeCompare(b.subjectName);
  });
}

export async function getAdminCookCases(): Promise<AdminCookCasesGroup[]> {
  if (!isSupabaseConfigured()) {
    const store = getMockAdminStore();
    const cookMap = new Map(store.cooks.map((c) => [c.userId, c]));
    const peopleMap = new Map(store.people.map((p) => [p.id, p]));
    const groups = new Map<string, AdminCookCasesGroup>();

    for (const item of store.cases) {
      const key = item.subjectUserId ?? item.subjectName;
      let group = groups.get(key);
      if (!group) {
        const cook = item.subjectUserId ? cookMap.get(item.subjectUserId) : undefined;
        const person = item.subjectUserId ? peopleMap.get(item.subjectUserId) : undefined;
        const role: "cook" | "learner" | "member" =
          cook || person?.role === "cook"
            ? "cook"
            : person?.role === "learner"
              ? "learner"
              : "member";
        group = {
          subjectKey: key,
          subjectUserId: item.subjectUserId,
          subjectName: item.subjectName,
          subjectMaskedEmail: item.subjectMaskedEmail,
          role,
          city: cook?.city ?? person?.city ?? null,
          region: cook?.region ?? null,
          speciality: cook?.speciality ?? null,
          openCases: [],
          resolvedCases: [],
        };
        groups.set(key, group);
      }
      if (item.status === "open") {
        group.openCases.push(item);
      } else {
        group.resolvedCases.push(item);
      }
    }

    const result = Array.from(groups.values())
      .filter((g) => g.openCases.length > 0)
      .map((g) => ({
        ...g,
        openCases: sortCasesByPriority(g.openCases),
        resolvedCases: [...g.resolvedCases].sort((a, b) =>
          (b.decidedAt ?? b.createdAt).localeCompare(a.decidedAt ?? a.createdAt),
        ),
      }));

    return sortCookCaseGroups(result);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data: reports } = await supabase
    .from("reports")
    .select(
      "id, type, priority, source, report_count, reporter_id, subject_user_id, class_id, summary, evidence, suggested_action, status, decision, decided_at, created_at",
    )
    .order("created_at", { ascending: false });

  if (!reports?.length) return [];

  const userIds = Array.from(
    new Set(
      reports
        .flatMap((r) => [r.reporter_id, r.subject_user_id])
        .filter((v): v is string => Boolean(v)),
    ),
  );
  const subjectIds = Array.from(
    new Set(reports.map((r) => r.subject_user_id).filter((v): v is string => Boolean(v))),
  );
  const classIds = Array.from(
    new Set(reports.map((r) => r.class_id).filter((v): v is string => Boolean(v))),
  );

  const [profilesRes, cooksRes, classesRes] = await Promise.all([
    userIds.length
      ? supabase.from("profiles").select("id, full_name, role, city").in("id", userIds)
      : Promise.resolve({
          data: [] as Array<{ id: string; full_name: string; role: string; city: string | null }>,
        }),
    subjectIds.length
      ? supabase
          .from("cook_profiles")
          .select("user_id, region, speciality")
          .in("user_id", subjectIds)
      : Promise.resolve({
          data: [] as Array<{ user_id: string; region: string; speciality: string }>,
        }),
    classIds.length
      ? supabase.from("classes").select("id, title").in("id", classIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string }> }),
  ]);

  const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
  const cookMap = new Map((cooksRes.data ?? []).map((c) => [c.user_id, c]));
  const classMap = new Map((classesRes.data ?? []).map((c) => [c.id, c.title]));

  const groups = new Map<string, AdminCookCasesGroup>();

  for (const r of reports) {
    const suggested = (r.suggested_action as CaseDecision) || "warn";
    const subjectProfile = r.subject_user_id ? profileMap.get(r.subject_user_id) : undefined;
    const subjectName = subjectProfile?.full_name || "Account";
    const subjectMaskedEmail = maskEmail(`${subjectName.toLowerCase().replace(/\s+/g, ".")}@rasa`);
    const key = r.subject_user_id ?? subjectName;

    const mappedCase: AdminCase = {
      id: r.id,
      type: r.type,
      priority: r.priority,
      source: r.source,
      reportCount: r.report_count,
      reporterName: r.reporter_id ? profileMap.get(r.reporter_id)?.full_name ?? null : null,
      subjectUserId: r.subject_user_id,
      subjectName,
      subjectMaskedEmail,
      classId: r.class_id,
      classTitle: r.class_id ? classMap.get(r.class_id) ?? null : null,
      summary: r.summary,
      evidence: (r.evidence as Record<string, string | number | boolean>) ?? {},
      suggestedAction: suggested,
      suggestedReason: SUGGESTED_REASON_BY_ACTION[suggested],
      status: r.status,
      decision: (r.decision as CaseDecision | null) ?? null,
      decidedAt: r.decided_at ?? null,
      createdAt: r.created_at,
    };

    let group = groups.get(key);
    if (!group) {
      const cookMeta = r.subject_user_id ? cookMap.get(r.subject_user_id) : undefined;
      const role: "cook" | "learner" | "member" =
        cookMeta || subjectProfile?.role === "cook"
          ? "cook"
          : subjectProfile?.role === "learner"
            ? "learner"
            : "member";
      group = {
        subjectKey: key,
        subjectUserId: r.subject_user_id,
        subjectName,
        subjectMaskedEmail,
        role,
        city: subjectProfile?.city ?? null,
        region: cookMeta?.region || null,
        speciality: cookMeta?.speciality || null,
        openCases: [],
        resolvedCases: [],
      };
      groups.set(key, group);
    }

    if (mappedCase.status === "open") {
      group.openCases.push(mappedCase);
    } else {
      group.resolvedCases.push(mappedCase);
    }
  }

  const result = Array.from(groups.values())
    .filter((g) => g.openCases.length > 0)
    .map((g) => ({
      ...g,
      openCases: sortCasesByPriority(g.openCases),
      resolvedCases: [...g.resolvedCases].sort((a, b) =>
        (b.decidedAt ?? b.createdAt).localeCompare(a.decidedAt ?? a.createdAt),
      ),
    }));

  return sortCookCaseGroups(result);
}

export async function getAdminPendingCooks(): Promise<AdminCookApplication[]> {
  if (!isSupabaseConfigured()) {
    return getMockAdminStore().cooks.filter((c) => c.reviewStatus === "pending");
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data: cooks } = await supabase
    .from("cook_profiles")
    .select(
      "user_id, bio, region, speciality, teach_langs, id_checked, food_safety_checked, kitchen_video_checked, trial_done, id_doc_path, food_safety_doc_path, kitchen_video_path, review_status, created_at",
    )
    .eq("review_status", "pending")
    .order("created_at", { ascending: true });

  if (!cooks?.length) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, city")
    .in(
      "id",
      cooks.map((c) => c.user_id),
    );
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return Promise.all(
    cooks.map(async (c): Promise<AdminCookApplication> => {
      const profile = profileMap.get(c.user_id);
      const docPaths = [
        { label: "National ID", path: c.id_doc_path as string | null },
        { label: "Food-safety certificate", path: c.food_safety_doc_path as string | null },
        { label: "Kitchen walkthrough video", path: c.kitchen_video_path as string | null },
      ].filter((d) => Boolean(d.path));

      const docs = await Promise.all(
        docPaths.map(async (doc) => {
          if (!doc.path) return { label: doc.label, signedUrl: null, path: null };
          const { data: signed } = await supabase.storage
            .from("cook-docs")
            .createSignedUrl(doc.path, 3600);
          return {
            label: doc.label,
            signedUrl: signed?.signedUrl ?? null,
            path: doc.path,
          };
        }),
      );

      return {
        userId: c.user_id,
        fullName: profile?.full_name || "New cook",
        city: profile?.city || "Sri Lanka",
        region: c.region || "Not set",
        speciality: c.speciality || "Sri Lankan home cooking",
        bio: c.bio || "No bio added yet.",
        teachLangs: c.teach_langs ?? ["si"],
        idChecked: c.id_checked,
        foodSafetyChecked: c.food_safety_checked,
        kitchenVideoChecked: c.kitchen_video_checked,
        trialDone: c.trial_done,
        reviewStatus: c.review_status,
        docs,
        createdAt: c.created_at,
      };
    }),
  );
}

export async function getAdminPendingClasses(): Promise<AdminPendingClass[]> {
  if (!isSupabaseConfigured()) {
    return getMockAdminStore().classes.filter((c) => c.reviewStatus === "pending");
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data: classes } = await supabase
    .from("classes")
    .select(
      "id, cook_id, title, description, price_cents, spoken_lang, starts_at, duration_minutes, review_status, fix_note, created_at",
    )
    .eq("review_status", "pending")
    .order("created_at", { ascending: true });

  if (!classes?.length) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, city")
    .in(
      "id",
      classes.map((c) => c.cook_id),
    );
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return classes.map((c) => {
    const cook = profileMap.get(c.cook_id);
    return {
      id: c.id,
      cookId: c.cook_id,
      cookName: cook?.full_name || "Cook",
      cookCity: cook?.city || "Sri Lanka",
      title: c.title,
      description: c.description,
      priceCents: c.price_cents,
      spokenLang: c.spoken_lang,
      startsAt: c.starts_at,
      durationMinutes: c.duration_minutes,
      reviewStatus: c.review_status,
      fixNote: c.fix_note,
      createdAt: c.created_at,
    };
  });
}

export async function getAdminPendingRefunds(): Promise<AdminRefundRequest[]> {
  if (!isSupabaseConfigured()) {
    return getMockAdminStore().refunds.filter((r) => r.status === "pending");
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data: refunds } = await supabase
    .from("refund_requests")
    .select("id, booking_id, learner_id, amount_cents, reason, meets_policy, status, created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (!refunds?.length) return [];

  const learnerIds = Array.from(new Set(refunds.map((r) => r.learner_id)));
  const bookingIds = Array.from(new Set(refunds.map((r) => r.booking_id)));

  const [profilesRes, bookingsRes] = await Promise.all([
    supabase.from("profiles").select("id, full_name").in("id", learnerIds),
    supabase.from("bookings").select("id, class_id").in("id", bookingIds),
  ]);

  const classIds = Array.from(
    new Set((bookingsRes.data ?? []).map((b) => b.class_id).filter(Boolean)),
  );
  const { data: classes } = classIds.length
    ? await supabase.from("classes").select("id, title").in("id", classIds)
    : { data: [] as Array<{ id: string; title: string }> };

  const nameMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p.full_name]));
  const classByBooking = new Map(
    (bookingsRes.data ?? []).map((b) => [
      b.id,
      classes?.find((c) => c.id === b.class_id)?.title ?? "Live class",
    ]),
  );

  return refunds.map((r) => {
    const learnerName = nameMap.get(r.learner_id) || "Learner";
    return {
      id: r.id,
      bookingId: r.booking_id,
      learnerId: r.learner_id,
      learnerName,
      learnerMaskedEmail: maskEmail(`${learnerName.toLowerCase().replace(/\s+/g, ".")}@mail`),
      classTitle: classByBooking.get(r.booking_id) || "Live class",
      amountCents: r.amount_cents,
      reason: r.reason,
      meetsPolicy: r.meets_policy,
      status: r.status,
      createdAt: r.created_at,
    };
  });
}

export async function getAdminLiveClasses(): Promise<AdminLiveClass[]> {
  if (!isSupabaseConfigured()) {
    return getMockAdminStore().liveClasses;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data: classes } = await supabase
    .from("classes")
    .select("id, cook_id, title, starts_at")
    .order("starts_at", { ascending: false });

  if (!classes?.length) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, city")
    .in(
      "id",
      classes.map((c) => c.cook_id),
    );
  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return Promise.all(
    classes.map(async (c) => {
      const cook = profileMap.get(c.cook_id);
      const { data: bookings } = await supabase
        .from("bookings")
        .select("learner_id")
        .eq("class_id", c.id)
        .eq("status", "paid");

      const learnerIds = (bookings ?? []).map((b) => b.learner_id);
      const { data: learnerProfiles } = learnerIds.length
        ? await supabase.from("profiles").select("id, full_name").in("id", learnerIds)
        : { data: [] as Array<{ id: string; full_name: string }> };

      return {
        id: c.id,
        title: c.title,
        cookId: c.cook_id,
        cookName: cook?.full_name || "Cook",
        cookCity: cook?.city || "Sri Lanka",
        startedAt: c.starts_at,
        viewerCount: learnerProfiles?.length ?? 0,
        transcript: [
          {
            id: "live-1",
            time: "Live",
            originalSi: "පළමුව තෙල් ටික රත් කරගන්න.",
            translation: "First heat a little coconut oil in the pan.",
          },
        ],
        participants: (learnerProfiles ?? []).map((lp) => ({
          id: lp.id,
          name: lp.full_name || "Learner",
          role: "learner" as const,
        })),
      };
    }),
  );
}

export async function searchAdminPeople(query: string): Promise<AdminPerson[]> {
  const q = query.trim().toLowerCase();
  if (!isSupabaseConfigured()) {
    const all = getMockAdminStore().people;
    if (!q) return all;
    return all.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) || p.maskedEmail.toLowerCase().includes(q),
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase.rpc("admin_search_people", { p_query: query.trim() });
  if (!Array.isArray(data)) return [];

  return data.map((row) => ({
    id: String(row.id),
    fullName: String(row.full_name || "Member"),
    maskedEmail: String(row.masked_email || ""),
    role: row.role,
    status: row.status === "suspended" ? "suspended" : "active",
    suspendedReason: row.suspended_reason ?? null,
    city: row.city ?? null,
    reportCount: Number(row.report_count ?? 0),
    createdAt: String(row.created_at),
  }));
}

export async function getAdminActions(limit = 50, page = 1): Promise<AdminActionLog[]> {
  if (!isSupabaseConfigured()) {
    const all = getMockAdminStore().actions;
    const offset = (page - 1) * limit;
    return all.slice(offset, offset + limit);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const from = (page - 1) * limit;
  const to = from + limit - 1;
  const { data: actions } = await supabase
    .from("admin_actions")
    .select("id, actor_id, action, target_type, target_id, reason, note, created_at, undone_at")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (!actions?.length) return [];

  const actorIds = Array.from(new Set(actions.map((a) => a.actor_id)));
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", actorIds);
  const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));

  return actions.map((a) => ({
    id: a.id,
    actorId: a.actor_id,
    actorName: nameMap.get(a.actor_id) || "Staff",
    action: a.action,
    targetType: a.target_type,
    targetId: a.target_id,
    reason: a.reason,
    note: a.note,
    createdAt: a.created_at,
    undoneAt: a.undone_at,
  }));
}
