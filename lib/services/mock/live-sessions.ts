import type { LiveSessions } from "../live-sessions";

/** Nothing to save without a database. */
export const mockLiveSessions: LiveSessions = {
  async setLive() {},
};
