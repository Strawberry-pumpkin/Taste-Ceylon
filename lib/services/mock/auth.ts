import { cookies } from "next/headers";
import type { Auth, Role, Session } from "../auth";
import {
  MOCK_AAL_COOKIE,
  MOCK_CITY_COOKIE,
  MOCK_LANG_COOKIE,
  MOCK_NAME_COOKIE,
  MOCK_PLAN_COOKIE,
  MOCK_ROLE_COOKIE,
  MOCK_STATUS_COOKIE,
  MOCK_SUSPENDED_REASON_COOKIE,
} from "./constants";

export { MOCK_ROLE_COOKIE };

/**
 * Seeded accounts for local development. Staff exist only here (and, in production,
 * as rows added by hand in the database) because staff cannot sign up.
 */
export const MOCK_USERS: Record<Role, Session> = {
  learner: {
    userId: "30000000-0000-0000-0000-000000000001",
    name: "Maya Kumari",
    role: "learner",
    email: "maya.k@mail.example",
    captionLang: "en",
    city: "London",
    status: "active",
    aal: "aal1",
  },
  cook: {
    userId: "20000000-0000-0000-0000-000000000004",
    name: "Nirmala De Silva",
    role: "cook",
    email: "nirmala@example.com",
    captionLang: "en",
    city: "Galle",
    status: "active",
    aal: "aal1",
  },
  moderator: {
    userId: "10000000-0000-0000-0000-000000000001",
    name: "Amaya Perera",
    role: "moderator",
    email: "moderator@rasa.example",
    captionLang: "en",
    city: "Colombo",
    status: "active",
    aal: "aal2",
  },
  support: {
    userId: "10000000-0000-0000-0000-000000000003",
    name: "Kasun Fernando",
    role: "support",
    email: "support@rasa.example",
    captionLang: "en",
    city: "Colombo",
    status: "active",
    aal: "aal2",
  },
  admin: {
    userId: "10000000-0000-0000-0000-000000000002",
    name: "Dilshan Silva",
    role: "admin",
    email: "admin@rasa.example",
    captionLang: "en",
    city: "Colombo",
    status: "active",
    aal: "aal2",
  },
};

function isRole(value: string | undefined): value is Role {
  return value !== undefined && value in MOCK_USERS;
}

/**
 * Who you are signed in as: the `mock_role` cookie, else MOCK_SESSION_ROLE in .env.local.
 * Neither set = signed out. Reading cookies() keeps the session a per-request value.
 */
export const mockAuth: Auth = {
  async getSession() {
    const store = await cookies();
    const fromCookie = store.get(MOCK_ROLE_COOKIE)?.value;
    const role = fromCookie ?? process.env.MOCK_SESSION_ROLE;
    if (!isRole(role)) return null;

    const base = MOCK_USERS[role];
    const aalCookie = store.get(MOCK_AAL_COOKIE)?.value;
    const statusCookie = store.get(MOCK_STATUS_COOKIE)?.value;

    return {
      ...base,
      name: store.get(MOCK_NAME_COOKIE)?.value || base.name,
      city: store.get(MOCK_CITY_COOKIE)?.value ?? base.city,
      captionLang: store.get(MOCK_LANG_COOKIE)?.value || base.captionLang,
      status: statusCookie === "suspended" ? "suspended" : "active",
      suspendedReason: store.get(MOCK_SUSPENDED_REASON_COOKIE)?.value ?? null,
      plan: store.get(MOCK_PLAN_COOKIE)?.value === "plus" ? "plus" : "free",
      aal: aalCookie === "aal2" ? "aal2" : fromCookie ? "aal1" : base.aal,
    };
  },
};
