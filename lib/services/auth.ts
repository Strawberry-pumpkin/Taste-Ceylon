import type { Plan } from "@/lib/pricing";

export type LearnerRole = "learner";
export type CookRole = "cook";
export type StaffRole = "moderator" | "support" | "admin";
export type Role = LearnerRole | CookRole | StaffRole;

export const STAFF_ROLES: readonly StaffRole[] = ["moderator", "support", "admin"];

export function isStaff(role: Role): role is StaffRole {
  return (STAFF_ROLES as readonly Role[]).includes(role);
}

export interface Session {
  userId: string;
  name: string;
  role: Role;
  email?: string;
  captionLang?: string;
  city?: string | null;
  avatarUrl?: string | null;
  status?: "active" | "suspended";
  suspendedReason?: string | null;
  aal?: "aal1" | "aal2";
  /** Paid plan. Missing = "free". Plus only while it is paid up. */
  plan?: Plan;
  /** When Plus renews (or runs out, if cancelled). */
  planRenewsAt?: string | null;
}

/**
 * Sign-up creates learner and cook accounts only. Staff accounts are added by hand
 * in the database; nothing in this interface may create or grant a staff role.
 */
export interface Auth {
  getSession(): Promise<Session | null>;
}
