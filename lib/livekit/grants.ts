import { TrackSource, type VideoGrant } from "livekit-server-sdk";
import type { RoomRole } from "@/lib/services/video-room";

/**
 * What each role may do in a class room. LiveKit grants anything left out, so every
 * permission is listed. Learners watch only; the cook publishes camera and microphone
 * (no screen sharing) and nobody sends data, because questions go through the server.
 */
export function buildGrant(role: RoomRole, room: string): VideoGrant {
  const base = {
    roomJoin: true,
    room,
    canSubscribe: true,
    canPublishData: false,
    canUpdateOwnMetadata: false,
    hidden: false,
  };

  if (role === "cook") {
    return {
      ...base,
      canPublish: true,
      canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE],
    };
  }
  return { ...base, canPublish: false, canPublishSources: [] };
}
