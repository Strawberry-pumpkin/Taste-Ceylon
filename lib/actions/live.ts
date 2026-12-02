"use server";

import { randomUUID } from "node:crypto";
import { AccessToken } from "livekit-server-sdk";
import { getClass } from "@/content/classes";
import { buildGrant } from "@/lib/livekit/grants";
import { getLivekitConfig, livekitApi } from "@/lib/livekit/server";
import { auth, entitlements } from "@/lib/services";
import type { RoomRole } from "@/lib/services/video-room";

export type JoinResult =
  | { ok: true; url: string; token: string }
  | { ok: false; error: "signed-out" | "not-allowed" | "unavailable" };

/** A token only needs to outlive the longest class plus a late start. Reconnects reuse it. */
const TOKEN_TTL = "3h";

/**
 * Checks who is asking and hands back a token for that class's room.
 * TODO: the class id is a content slug today; it becomes the Supabase class id.
 */
export async function getJoinTokenAction(classId: string, role: RoomRole): Promise<JoinResult> {
  const session = await auth.getSession();
  if (!session) return { ok: false, error: "signed-out" };
  if (session.status === "suspended") return { ok: false, error: "not-allowed" };

  const liveClass = getClass(classId);
  if (!liveClass) return { ok: false, error: "not-allowed" };

  const config = getLivekitConfig();
  if (!config) return { ok: false, error: "unavailable" };

  if (role === "cook") {
    // Only the cook who owns the class may publish.
    if (session.role !== "cook" || session.userId !== liveClass.cookUserId) {
      return { ok: false, error: "not-allowed" };
    }
  } else if (!(await entitlements.canJoin(session.userId, classId))) {
    return { ok: false, error: "not-allowed" };
  }

  // A second tab or device must not kick out the first, so learners get a suffix.
  const identity = role === "cook" ? session.userId : `${session.userId}:${randomUUID().slice(0, 8)}`;
  const token = new AccessToken(config.apiKey, config.secret, { identity, ttl: TOKEN_TTL });
  token.addGrant(buildGrant(role, classId));
  return { ok: true, url: config.url, token: await token.toJwt() };
}

/** Ends the class for everyone: closes the room, which disconnects every learner. */
export async function endLiveClassAction(
  classId: string,
): Promise<{ ok: true } | { ok: false; error: "not-allowed" | "unavailable" }> {
  const session = await auth.getSession();
  const liveClass = getClass(classId);
  if (!session || session.role !== "cook" || !liveClass || session.userId !== liveClass.cookUserId) {
    return { ok: false, error: "not-allowed" };
  }

  const config = getLivekitConfig();
  if (!config) return { ok: false, error: "unavailable" };

  try {
    await livekitApi(config).room.deleteRoom(classId);
  } catch (error) {
    // A room nobody joined does not exist; that still counts as ended.
    if ((error as { status?: number }).status !== 404) return { ok: false, error: "unavailable" };
  }
  return { ok: true };
}
