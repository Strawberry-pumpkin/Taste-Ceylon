export type AdminSectionId =
  | "home"
  | "cases"
  | "cooks"
  | "content"
  | "refunds"
  | "live"
  | "people"
  | "log";

export type ReportPriority = "urgent" | "soon" | "later";
export type CaseDecision = "dismiss" | "warn" | "remove_content" | "refund" | "suspend";
export type CookDecision = "approve" | "changes" | "reject";
export type ContentDecision = "publish" | "send_back";
export type RefundDecision = "approve" | "decline";

export type AdminCase = {
  id: string;
  type: "chat" | "noshow" | "payment" | "translation" | "content" | "profile";
  priority: ReportPriority;
  source: "auto" | "users";
  reportCount: number;
  reporterName: string | null;
  subjectUserId: string | null;
  subjectName: string;
  subjectMaskedEmail: string;
  classId: string | null;
  classTitle: string | null;
  summary: string;
  evidence: Record<string, string | number | boolean>;
  suggestedAction: CaseDecision;
  suggestedReason: string;
  status: "open" | "done";
  decision?: CaseDecision | null;
  decidedAt?: string | null;
  createdAt: string;
};

export type AdminCookCasesGroup = {
  subjectKey: string;
  subjectUserId: string | null;
  subjectName: string;
  subjectMaskedEmail: string;
  role: "cook" | "learner" | "member";
  city: string | null;
  region: string | null;
  speciality: string | null;
  openCases: AdminCase[];
  resolvedCases: AdminCase[];
};

export type AdminCookApplication = {
  userId: string;
  fullName: string;
  city: string;
  region: string;
  speciality: string;
  bio: string;
  teachLangs: string[];
  idChecked: boolean;
  foodSafetyChecked: boolean;
  kitchenVideoChecked: boolean;
  trialDone: boolean;
  reviewStatus: "pending" | "approved" | "changes" | "rejected";
  docs: Array<{ label: string; signedUrl: string | null; path: string | null }>;
  createdAt: string;
};

export type AdminPendingClass = {
  id: string;
  cookId: string;
  cookName: string;
  cookCity: string;
  title: string;
  description: string;
  priceCents: number;
  spokenLang: string;
  startsAt: string;
  durationMinutes: number;
  reviewStatus: "draft" | "pending" | "published" | "sent_back";
  fixNote: string | null;
  createdAt: string;
};

export type AdminRefundRequest = {
  id: string;
  bookingId: string;
  learnerId: string;
  learnerName: string;
  learnerMaskedEmail: string;
  classTitle: string;
  amountCents: number;
  reason: string;
  meetsPolicy: boolean;
  status: "pending" | "approved" | "declined";
  createdAt: string;
};

export type AdminLiveClass = {
  id: string;
  title: string;
  cookId: string;
  cookName: string;
  cookCity: string;
  startedAt: string;
  viewerCount: number;
  transcript: Array<{ id: string; time: string; originalSi: string; translation: string }>;
  participants: Array<{ id: string; name: string; role: "learner" | "cook" }>;
};

export type AdminPerson = {
  id: string;
  fullName: string;
  maskedEmail: string;
  role: "learner" | "cook" | "moderator" | "support" | "admin";
  status: "active" | "suspended";
  suspendedReason: string | null;
  city: string | null;
  reportCount: number;
  createdAt: string;
};

export type AdminActionLog = {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  note: string | null;
  createdAt: string;
  undoneAt: string | null;
};

export type AdminCounts = {
  cases: number;
  cooks: number;
  content: number;
  refunds: number;
  live: number;
};

export type UndoItem = {
  kind: "case" | "cook" | "content" | "refund" | "user";
  targetId: string;
  decision: string;
  reason: string;
  note?: string;
  label: string;
};

export function maskEmail(email: string | null | undefined): string {
  if (!email) return "hidden";
  const at = email.indexOf("@");
  if (at <= 0) return "hidden";
  const local = email.slice(0, at);
  const domain = email.slice(at);
  const prefix = local.length <= 2 ? local[0] ?? "" : local.slice(0, 3);
  return `${prefix}•••${domain}`;
}
