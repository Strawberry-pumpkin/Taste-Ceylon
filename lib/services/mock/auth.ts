import { cookies } from "next/headers";
import type { Auth, Role, Session } from "../auth";

/**
 * Seeded accounts for local development. Staff exist only here (and, in production,
 * as rows added by hand in the database) because staff cannot sign up.
 */
export const MOCK_USERS: Record<Role, Session> = {
  learner: { userId: "u_learner", name: "Sample learner", role: "learner" },
  cook: { userId: "u_cook", name: "Sample cook", role: "cook" },
  moderator: { userId: "u_moderator", name: "Sample moderator", role: "moderator" },
  support: { userId: "u_support", name: "Sample support", role: "support" },
  admin: { userId: "u_admin", name: "Sample admin", role: "admin" },
};

export const MOCK_ROLE_COOKIE = "mock_role";

function isRole(value: string | undefined): value is Role {
  return value !== undefined && value in MOCK_USERS;
}

/**
 * Who you are signed in as: the `mock_role` cookie, else MOCK_SESSION_ROLE in .env.local.
 * Neither set = signed out. Reading cookies() keeps the session a per-request value.
 */
export const mockAuth: Auth = {
  async getSession() {
    const fromCookie = (await cookies()).get(MOCK_ROLE_COOKIE)?.value;
    const role = fromCookie ?? process.env.MOCK_SESSION_ROLE;
    return isRole(role) ? MOCK_USERS[role] : null;
  },
};
