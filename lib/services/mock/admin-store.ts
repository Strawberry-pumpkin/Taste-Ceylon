import type {
  AdminActionLog,
  AdminCase,
  AdminCookApplication,
  AdminCounts,
  AdminLiveClass,
  AdminPendingClass,
  AdminPerson,
  AdminRefundRequest,
  CaseDecision,
  ContentDecision,
  CookDecision,
  RefundDecision,
} from "@/lib/admin/types";

type MockAdminStore = {
  cases: AdminCase[];
  cooks: AdminCookApplication[];
  classes: AdminPendingClass[];
  refunds: AdminRefundRequest[];
  liveClasses: AdminLiveClass[];
  people: AdminPerson[];
  actions: AdminActionLog[];
};

const SUGGESTED_REASONS: Record<CaseDecision, string> = {
  dismiss: "Reviewed report; no policy issue found.",
  warn: "Sent written warning to keep classes respectful and accurate.",
  remove_content: "Unpublished class until photo and allergen details are updated.",
  refund: "Issued full refund due to missed or disrupted live session.",
  suspend: "Suspended account for repeated safety or payment violations.",
};

function createInitialStore(): MockAdminStore {
  return {
    cases: [
      {
        id: "case-1",
        type: "chat",
        priority: "urgent",
        source: "auto",
        reportCount: 3,
        reporterName: "Maya Kumari",
        subjectUserId: "30000000-0000-0000-0000-000000000002",
        subjectName: "Kenji Takahashi",
        subjectMaskedEmail: "ken•••@mail.example",
        classId: "40000000-0000-0000-0000-000000000001",
        classTitle: "Kottu night: street-style chop",
        summary: "Repeated abusive messages flagged in live class chat",
        evidence: { flagged_messages: 3, window: "2 minutes", channel: "Live Q&A" },
        suggestedAction: "suspend",
        suggestedReason: SUGGESTED_REASONS.suspend,
        status: "open",
        createdAt: "2026-12-01T02:55:00Z",
      },
      {
        id: "case-2",
        type: "noshow",
        priority: "urgent",
        source: "auto",
        reportCount: 2,
        reporterName: "Maya Kumari",
        subjectUserId: "20000000-0000-0000-0000-000000000001",
        subjectName: "Rizwan Hameed",
        subjectMaskedEmail: "riz•••@example.com",
        classId: "40000000-0000-0000-0000-000000000001",
        classTitle: "Kottu night: street-style chop",
        summary: "Cook did not join within 15 minutes of scheduled start",
        evidence: { scheduled_start: "18:00", checked_at: "18:16", waiting_learners: 4 },
        suggestedAction: "refund",
        suggestedReason: SUGGESTED_REASONS.refund,
        status: "open",
        createdAt: "2026-12-01T02:40:00Z",
      },
      {
        id: "case-3",
        type: "payment",
        priority: "urgent",
        source: "auto",
        reportCount: 4,
        reporterName: null,
        subjectUserId: "30000000-0000-0000-0000-000000000002",
        subjectName: "Kenji Takahashi",
        subjectMaskedEmail: "ken•••@mail.example",
        classId: null,
        classTitle: null,
        summary: "4 failed checkout attempts in 3 minutes (velocity guard)",
        evidence: { attempts: 4, window: "3 minutes", rule: "Card testing threshold" },
        suggestedAction: "suspend",
        suggestedReason: SUGGESTED_REASONS.suspend,
        status: "open",
        createdAt: "2026-12-01T02:20:00Z",
      },
      {
        id: "case-4",
        type: "translation",
        priority: "soon",
        source: "users",
        reportCount: 2,
        reporterName: "Kenji Takahashi",
        subjectUserId: "20000000-0000-0000-0000-000000000002",
        subjectName: "Kanthi Wijesekara",
        subjectMaskedEmail: "kan•••@example.com",
        classId: "40000000-0000-0000-0000-000000000002",
        classTitle: "Kiribath & festival sweets",
        summary: "Japanese caption stream lagged behind spice measurements",
        evidence: { language: "ja", lag_seconds: 18 },
        suggestedAction: "warn",
        suggestedReason: SUGGESTED_REASONS.warn,
        status: "open",
        createdAt: "2026-12-01T01:50:00Z",
      },
      {
        id: "case-5",
        type: "content",
        priority: "soon",
        source: "users",
        reportCount: 1,
        reporterName: "Maya Kumari",
        subjectUserId: "20000000-0000-0000-0000-000000000004",
        subjectName: "Nirmala De Silva",
        subjectMaskedEmail: "nir•••@example.com",
        classId: "40000000-0000-0000-0000-000000000004",
        classTitle: "Clay-pot fish ambul thiyal",
        summary: "Class listing missing fish allergen tag in summary",
        evidence: { missing_field: "allergens", dish: "Ambul thiyal" },
        suggestedAction: "remove_content",
        suggestedReason: SUGGESTED_REASONS.remove_content,
        status: "open",
        createdAt: "2026-12-01T01:30:00Z",
      },
      {
        id: "case-6",
        type: "chat",
        priority: "soon",
        source: "users",
        reportCount: 1,
        reporterName: "Tharshan Sivakumar",
        subjectUserId: "30000000-0000-0000-0000-000000000001",
        subjectName: "Maya Kumari",
        subjectMaskedEmail: "may•••@mail.example",
        classId: "40000000-0000-0000-0000-000000000003",
        classTitle: "Hoppers from scratch",
        summary: "Learner posted promotional links in class Q&A",
        evidence: { links_posted: 2 },
        suggestedAction: "warn",
        suggestedReason: SUGGESTED_REASONS.warn,
        status: "open",
        createdAt: "2026-12-01T01:05:00Z",
      },
      {
        id: "case-7",
        type: "profile",
        priority: "later",
        source: "users",
        reportCount: 1,
        reporterName: "Kenji Takahashi",
        subjectUserId: "20000000-0000-0000-0000-000000000001",
        subjectName: "Rizwan Hameed",
        subjectMaskedEmail: "riz•••@example.com",
        classId: null,
        classTitle: null,
        summary: "City field spelling mismatch on public cook card",
        evidence: { reported_city: "Colombo 03" },
        suggestedAction: "dismiss",
        suggestedReason: SUGGESTED_REASONS.dismiss,
        status: "open",
        createdAt: "2026-11-30T22:10:00Z",
      },
      {
        id: "case-8",
        type: "translation",
        priority: "later",
        source: "users",
        reportCount: 1,
        reporterName: "Maya Kumari",
        subjectUserId: "20000000-0000-0000-0000-000000000003",
        subjectName: "Tharshan Sivakumar",
        subjectMaskedEmail: "tha•••@example.com",
        classId: "40000000-0000-0000-0000-000000000003",
        classTitle: "Hoppers from scratch",
        summary: "Minor transliteration typo for curry leaves in caption",
        evidence: { term: "karapincha" },
        suggestedAction: "dismiss",
        suggestedReason: SUGGESTED_REASONS.dismiss,
        status: "open",
        createdAt: "2026-11-30T20:40:00Z",
      },
    ],
    cooks: [
      {
        userId: "20000000-0000-0000-0000-000000000004",
        fullName: "Nirmala De Silva",
        city: "Galle",
        region: "South",
        speciality: "Ambul thiyal & southern curries",
        bio: "Southern sour fish ambul thiyal and clay-pot coastal lunches taught from our family kitchen in Galle.",
        teachLangs: ["si", "en"],
        idChecked: true,
        foodSafetyChecked: true,
        kitchenVideoChecked: false,
        trialDone: false,
        reviewStatus: "pending",
        docs: [
          { label: "National ID (front)", signedUrl: "/hero.jpg", path: "cook-docs/nirmala/id.jpg" },
          { label: "Food-safety certificate", signedUrl: "/fishambul.jpg", path: "cook-docs/nirmala/food-safety.jpg" },
        ],
        createdAt: "2026-11-30T14:00:00Z",
      },
    ],
    classes: [
      {
        id: "40000000-0000-0000-0000-000000000004",
        cookId: "20000000-0000-0000-0000-000000000004",
        cookName: "Nirmala De Silva",
        cookCity: "Galle",
        title: "Clay-pot fish ambul thiyal",
        description: "Slow-simmered goraka sour tuna curry in an earthenware pot with roasted black pepper.",
        priceCents: 2800,
        spokenLang: "si",
        startsAt: "2026-12-08T12:00:00+05:30",
        durationMinutes: 90,
        reviewStatus: "pending",
        fixNote: null,
        createdAt: "2026-11-30T15:30:00Z",
      },
    ],
    refunds: [
      {
        id: "ref-1",
        bookingId: "50000000-0000-0000-0000-000000000001",
        learnerId: "30000000-0000-0000-0000-000000000001",
        learnerName: "Maya Kumari",
        learnerMaskedEmail: "may•••@mail.example",
        classTitle: "Kottu night: street-style chop",
        amountCents: 2520,
        reason: "Cook did not join on time",
        meetsPolicy: true,
        status: "pending",
        createdAt: "2026-12-01T02:30:00Z",
      },
      {
        id: "ref-2",
        bookingId: "50000000-0000-0000-0000-000000000002",
        learnerId: "30000000-0000-0000-0000-000000000002",
        learnerName: "Kenji Takahashi",
        learnerMaskedEmail: "ken•••@mail.example",
        classTitle: "Kiribath & festival sweets",
        amountCents: 3360,
        reason: "Cancelled 36 hours before class start",
        meetsPolicy: true,
        status: "pending",
        createdAt: "2026-12-01T01:20:00Z",
      },
      {
        id: "ref-3",
        bookingId: "50000000-0000-0000-0000-000000000003",
        learnerId: "30000000-0000-0000-0000-000000000001",
        learnerName: "Maya Kumari",
        learnerMaskedEmail: "may•••@mail.example",
        classTitle: "Hoppers from scratch",
        amountCents: 6300,
        reason: "Schedule conflict 48 hours ahead",
        meetsPolicy: true,
        status: "pending",
        createdAt: "2026-11-30T21:15:00Z",
      },
      {
        id: "ref-4",
        bookingId: "50000000-0000-0000-0000-000000000004",
        learnerId: "30000000-0000-0000-0000-000000000002",
        learnerName: "Kenji Takahashi",
        learnerMaskedEmail: "ken•••@mail.example",
        classTitle: "Kottu night: street-style chop",
        amountCents: 2520,
        reason: "Missed class after it started",
        meetsPolicy: false,
        status: "pending",
        createdAt: "2026-11-30T19:00:00Z",
      },
    ],
    liveClasses: [
      {
        id: "40000000-0000-0000-0000-000000000001",
        title: "Kottu night: street-style chop",
        cookId: "20000000-0000-0000-0000-000000000001",
        cookName: "Rizwan Hameed",
        cookCity: "Colombo",
        startedAt: "2026-12-01T02:45:00Z",
        viewerCount: 14,
        transcript: [
          {
            id: "t-1",
            time: "08:12",
            originalSi: "තැටිය හොඳට රත් වුණාම පොල්තෙල් මේස හැන්දක් දාන්න.",
            translation: "Once the griddle is hot, add one tablespoon of coconut oil.",
          },
          {
            id: "t-2",
            time: "08:28",
            originalSi: "කරපිංචා සහ ඉඟුරු සුදුළූණු සුවඳ එනකම් බදින්න.",
            translation: "Fry the curry leaves with ginger and garlic until fragrant.",
          },
        ],
        participants: [
          { id: "30000000-0000-0000-0000-000000000001", name: "Maya Kumari", role: "learner" },
          { id: "30000000-0000-0000-0000-000000000002", name: "Kenji Takahashi", role: "learner" },
        ],
      },
    ],
    people: [
      {
        id: "20000000-0000-0000-0000-000000000001",
        fullName: "Rizwan Hameed",
        maskedEmail: "riz•••@example.com",
        role: "cook",
        status: "active",
        suspendedReason: null,
        city: "Colombo",
        reportCount: 2,
        createdAt: "2026-11-12T09:00:00Z",
      },
      {
        id: "20000000-0000-0000-0000-000000000002",
        fullName: "Kanthi Wijesekara",
        maskedEmail: "kan•••@example.com",
        role: "cook",
        status: "active",
        suspendedReason: null,
        city: "Kandy",
        reportCount: 1,
        createdAt: "2026-11-15T10:00:00Z",
      },
      {
        id: "20000000-0000-0000-0000-000000000003",
        fullName: "Tharshan Sivakumar",
        maskedEmail: "tha•••@example.com",
        role: "cook",
        status: "active",
        suspendedReason: null,
        city: "Jaffna",
        reportCount: 1,
        createdAt: "2026-11-18T11:00:00Z",
      },
      {
        id: "20000000-0000-0000-0000-000000000004",
        fullName: "Nirmala De Silva",
        maskedEmail: "nir•••@example.com",
        role: "cook",
        status: "active",
        suspendedReason: null,
        city: "Galle",
        reportCount: 1,
        createdAt: "2026-11-30T14:00:00Z",
      },
      {
        id: "30000000-0000-0000-0000-000000000001",
        fullName: "Maya Kumari",
        maskedEmail: "may•••@mail.example",
        role: "learner",
        status: "active",
        suspendedReason: null,
        city: "London",
        reportCount: 1,
        createdAt: "2026-11-20T08:00:00Z",
      },
      {
        id: "30000000-0000-0000-0000-000000000002",
        fullName: "Kenji Takahashi",
        maskedEmail: "ken•••@mail.example",
        role: "learner",
        status: "active",
        suspendedReason: null,
        city: "Tokyo",
        reportCount: 2,
        createdAt: "2026-11-22T07:00:00Z",
      },
    ],
    actions: [
      {
        id: "act-1",
        actorId: "10000000-0000-0000-0000-000000000001",
        actorName: "Amaya Perera",
        action: "cook_approve",
        targetType: "cook_profile",
        targetId: "20000000-0000-0000-0000-000000000001",
        reason: "All four onboarding checks verified",
        note: "Strong kitchen audio",
        createdAt: "2026-11-30T18:00:00Z",
        undoneAt: null,
      },
      {
        id: "act-2",
        actorId: "10000000-0000-0000-0000-000000000002",
        actorName: "Dilshan Silva",
        action: "content_publish",
        targetType: "class",
        targetId: "40000000-0000-0000-0000-000000000002",
        reason: "Clear recipe steps and allergen list",
        note: null,
        createdAt: "2026-11-30T16:40:00Z",
        undoneAt: null,
      },
    ],
  };
}

const globalForMock = globalThis as typeof globalThis & { __rasaMockAdminStore?: MockAdminStore };

export function getMockAdminStore(): MockAdminStore {
  if (!globalForMock.__rasaMockAdminStore) {
    globalForMock.__rasaMockAdminStore = createInitialStore();
  }
  return globalForMock.__rasaMockAdminStore;
}

export function getMockAdminCounts(): AdminCounts {
  const s = getMockAdminStore();
  return {
    cases: s.cases.filter((c) => c.status === "open").length,
    cooks: s.cooks.filter((c) => c.reviewStatus === "pending").length,
    content: s.classes.filter((c) => c.reviewStatus === "pending").length,
    refunds: s.refunds.filter((r) => r.status === "pending").length,
    live: s.liveClasses.length,
  };
}

export function mockDecideCase(
  actor: { id: string; name: string },
  id: string,
  decision: CaseDecision,
  reason: string,
  note: string | null,
  undo: boolean,
) {
  const store = getMockAdminStore();
  const target = store.cases.find((c) => c.id === id);
  if (!target) return;

  if (undo) {
    target.status = "open";
    if (decision === "suspend" && target.subjectUserId) {
      const person = store.people.find((p) => p.id === target.subjectUserId);
      if (person) {
        person.status = "active";
        person.suspendedReason = null;
      }
    }
    if (decision === "refund" && target.classId) {
      const ref = store.refunds.find(
        (r) => r.status === "approved" && r.classTitle === target.classTitle,
      );
      if (ref) ref.status = "pending";
    }
    const orig = store.actions.find(
      (a) => a.targetType === "report" && a.targetId === id && a.undoneAt === null,
    );
    if (orig) orig.undoneAt = new Date().toISOString();
    store.actions.unshift({
      id: `act-${Date.now()}`,
      actorId: actor.id,
      actorName: actor.name,
      action: `undo_${decision}`,
      targetType: "report",
      targetId: id,
      reason,
      note,
      createdAt: new Date().toISOString(),
      undoneAt: null,
    });
    return;
  }

  target.status = "done";
  if (decision === "suspend" && target.subjectUserId) {
    const person = store.people.find((p) => p.id === target.subjectUserId);
    if (person) {
      person.status = "suspended";
      person.suspendedReason = reason;
    }
  }
  if (decision === "refund" && target.classTitle) {
    for (const ref of store.refunds) {
      if (ref.classTitle === target.classTitle && ref.status === "pending") {
        ref.status = "approved";
      }
    }
  }
  if (decision === "remove_content" && target.classId) {
    const cls = store.classes.find((c) => c.id === target.classId);
    if (cls) {
      cls.reviewStatus = "sent_back";
      cls.fixNote = reason;
    }
  }

  store.actions.unshift({
    id: `act-${Date.now()}`,
    actorId: actor.id,
    actorName: actor.name,
    action: `case_${decision}`,
    targetType: "report",
    targetId: id,
    reason,
    note,
    createdAt: new Date().toISOString(),
    undoneAt: null,
  });
}

export function mockDecideCook(
  actor: { id: string; name: string },
  userId: string,
  decision: CookDecision,
  reason: string,
  undo: boolean,
) {
  const store = getMockAdminStore();
  const cook = store.cooks.find((c) => c.userId === userId);
  if (!cook) return;

  if (undo) {
    cook.reviewStatus = "pending";
    const orig = store.actions.find(
      (a) => a.targetType === "cook_profile" && a.targetId === userId && a.undoneAt === null,
    );
    if (orig) orig.undoneAt = new Date().toISOString();
    store.actions.unshift({
      id: `act-${Date.now()}`,
      actorId: actor.id,
      actorName: actor.name,
      action: `undo_cook_${decision}`,
      targetType: "cook_profile",
      targetId: userId,
      reason,
      note: null,
      createdAt: new Date().toISOString(),
      undoneAt: null,
    });
    return;
  }

  cook.reviewStatus =
    decision === "approve" ? "approved" : decision === "changes" ? "changes" : "rejected";
  if (decision === "approve") {
    cook.idChecked = true;
    cook.foodSafetyChecked = true;
    cook.kitchenVideoChecked = true;
    cook.trialDone = true;
  }
  store.actions.unshift({
    id: `act-${Date.now()}`,
    actorId: actor.id,
    actorName: actor.name,
    action: `cook_${decision}`,
    targetType: "cook_profile",
    targetId: userId,
    reason,
    note: null,
    createdAt: new Date().toISOString(),
    undoneAt: null,
  });
}

export function mockDecideContent(
  actor: { id: string; name: string },
  classId: string,
  decision: ContentDecision,
  fixNote: string,
  undo: boolean,
) {
  const store = getMockAdminStore();
  const cls = store.classes.find((c) => c.id === classId);
  if (!cls) return;

  if (undo) {
    cls.reviewStatus = "pending";
    const orig = store.actions.find(
      (a) => a.targetType === "class" && a.targetId === classId && a.undoneAt === null,
    );
    if (orig) orig.undoneAt = new Date().toISOString();
    store.actions.unshift({
      id: `act-${Date.now()}`,
      actorId: actor.id,
      actorName: actor.name,
      action: `undo_content_${decision}`,
      targetType: "class",
      targetId: classId,
      reason: fixNote || "Content review decision",
      note: null,
      createdAt: new Date().toISOString(),
      undoneAt: null,
    });
    return;
  }

  cls.reviewStatus = decision === "publish" ? "published" : "sent_back";
  cls.fixNote = decision === "publish" ? null : fixNote;
  store.actions.unshift({
    id: `act-${Date.now()}`,
    actorId: actor.id,
    actorName: actor.name,
    action: `content_${decision}`,
    targetType: "class",
    targetId: classId,
    reason: fixNote || "Content review decision",
    note: null,
    createdAt: new Date().toISOString(),
    undoneAt: null,
  });
}

export function mockDecideRefund(
  actor: { id: string; name: string },
  id: string,
  decision: RefundDecision,
  reason: string,
  undo: boolean,
) {
  const store = getMockAdminStore();
  const ref = store.refunds.find((r) => r.id === id);
  if (!ref) return;

  if (undo) {
    ref.status = "pending";
    const orig = store.actions.find(
      (a) => a.targetType === "refund_request" && a.targetId === id && a.undoneAt === null,
    );
    if (orig) orig.undoneAt = new Date().toISOString();
    store.actions.unshift({
      id: `act-${Date.now()}`,
      actorId: actor.id,
      actorName: actor.name,
      action: `undo_refund_${decision}`,
      targetType: "refund_request",
      targetId: id,
      reason,
      note: null,
      createdAt: new Date().toISOString(),
      undoneAt: null,
    });
    return;
  }

  ref.status = decision === "approve" ? "approved" : "declined";
  store.actions.unshift({
    id: `act-${Date.now()}`,
    actorId: actor.id,
    actorName: actor.name,
    action: `refund_${decision}`,
    targetType: "refund_request",
    targetId: id,
    reason,
    note: null,
    createdAt: new Date().toISOString(),
    undoneAt: null,
  });
}

export function mockSetUserStatus(
  actor: { id: string; name: string },
  userId: string,
  status: "active" | "suspended",
  reason: string,
  undo: boolean,
) {
  const store = getMockAdminStore();
  const person = store.people.find((p) => p.id === userId);
  if (!person) return;

  if (undo) {
    person.status = status === "suspended" ? "active" : "suspended";
    person.suspendedReason = person.status === "suspended" ? reason : null;
    const orig = store.actions.find(
      (a) => a.targetType === "profile" && a.targetId === userId && a.undoneAt === null,
    );
    if (orig) orig.undoneAt = new Date().toISOString();
    store.actions.unshift({
      id: `act-${Date.now()}`,
      actorId: actor.id,
      actorName: actor.name,
      action: `undo_user_${status}`,
      targetType: "profile",
      targetId: userId,
      reason,
      note: null,
      createdAt: new Date().toISOString(),
      undoneAt: null,
    });
    return;
  }

  person.status = status;
  person.suspendedReason = status === "suspended" ? reason : null;
  store.actions.unshift({
    id: `act-${Date.now()}`,
    actorId: actor.id,
    actorName: actor.name,
    action: `user_${status}`,
    targetType: "profile",
    targetId: userId,
    reason,
    note: null,
    createdAt: new Date().toISOString(),
    undoneAt: null,
  });
}

export function mockLogLiveAction(
  actor: { id: string; name: string },
  classId: string,
  action: "remove_participant" | "end_class" | "message_cook",
  reason: string,
  targetUserId?: string,
) {
  const store = getMockAdminStore();
  if (action === "end_class") {
    store.liveClasses = store.liveClasses.filter((c) => c.id !== classId);
  } else if (action === "remove_participant" && targetUserId) {
    const cls = store.liveClasses.find((c) => c.id === classId);
    if (cls) {
      cls.participants = cls.participants.filter((p) => p.id !== targetUserId);
      cls.viewerCount = Math.max(0, cls.viewerCount - 1);
    }
  }
  store.actions.unshift({
    id: `act-${Date.now()}`,
    actorId: actor.id,
    actorName: actor.name,
    action: `live_${action}`,
    targetType: "class",
    targetId: classId,
    reason,
    note: targetUserId ? `participant:${targetUserId}` : null,
    createdAt: new Date().toISOString(),
    undoneAt: null,
  });
}
