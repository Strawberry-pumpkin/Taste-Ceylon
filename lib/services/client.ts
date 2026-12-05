// Browser-safe services (lib/services/index.ts is server only: it reads cookies).
// Supabase when NEXT_PUBLIC_SUPABASE_* are set, otherwise everything stays on this device.

import { livekitLiveTranslation } from "./livekit/live-translation";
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

export const liveTranslation: LiveTranslation = realVideo
  ? livekitLiveTranslation
  : mockLiveTranslation;
export const liveQuestions: LiveQuestions = realVideo
  ? createMockLiveQuestions({ sampleQuestions: false })
  : mockLiveQuestions;
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { mockSavedRecipes } from "./mock/saved-recipes";
import { mockScanHistory } from "./mock/scan-history";
import type { SavedRecipes } from "./saved-recipes";
import type { ScanHistory } from "./scan-history";
import { supabaseSavedRecipes } from "./supabase/saved-recipes";
import { supabaseScanHistory } from "./supabase/scan-history";

export const scanHistory: ScanHistory = isSupabaseConfigured()
  ? supabaseScanHistory
  : mockScanHistory;

export const savedRecipes: SavedRecipes = isSupabaseConfigured()
  ? supabaseSavedRecipes
  : mockSavedRecipes;
