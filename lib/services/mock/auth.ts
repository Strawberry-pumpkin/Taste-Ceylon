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

function isRole(value: string): value is Role {
  return value in MOCK_USERS;
}

/** Pick who you are signed in as with MOCK_SESSION_ROLE in .env.local; unset = signed out. */
export const mockAuth: Auth = {
  async getSession() {
    const role = process.env.MOCK_SESSION_ROLE;
    return role && isRole(role) ? MOCK_USERS[role] : null;
  },
};
