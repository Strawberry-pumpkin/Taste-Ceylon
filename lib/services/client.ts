// Browser-safe services (lib/services/index.ts is server only: it reads cookies).
// Swap mock implementations for real ones here (e.g. Supabase) once they exist.

import { livekitVideoRoom } from "./livekit/video-room";
import type { LiveQuestions } from "./live-questions";
import type { LiveTranslation } from "./live-translation";
import { createMockLiveQuestions, mockLiveQuestions } from "./mock/live-questions";
import { mockLiveTranslation } from "./mock/live-translation";
import { mockScanHistory } from "./mock/scan-history";
import { mockVideoRoom } from "./mock/video-room";
import type { ScanHistory } from "./scan-history";
import type { VideoRoom } from "./video-room";

export const scanHistory: ScanHistory = mockScanHistory;

// NEXT_PUBLIC_VIDEO_ROOM=livekit in .env.local turns on real video (needs LIVEKIT_* settings
// and a running LiveKit server). Anything else keeps the offline mock.
const realVideo = process.env.NEXT_PUBLIC_VIDEO_ROOM === "livekit";

export const videoRoom: VideoRoom = realVideo ? livekitVideoRoom : mockVideoRoom;

// Captions and questions are still simulated. Over real video they stay silent and empty
// rather than show made-up lines, until the caption worker and question channel exist.
const noCaptions: LiveTranslation = {
  subscribe: () => () => {},
  translateQuestion: async (text) => text,
};

export const liveTranslation: LiveTranslation = realVideo ? noCaptions : mockLiveTranslation;
export const liveQuestions: LiveQuestions = realVideo
  ? createMockLiveQuestions({ sampleQuestions: false })
  : mockLiveQuestions;
