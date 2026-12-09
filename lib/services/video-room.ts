export type RoomRole = "cook" | "learner";

/**
 * connecting: joining. waiting: in the room, the cook has not started (or has left).
 * live: the cook is here. ended: the class is over. failed: could not join or lost the room.
 */
export type RoomStatus = "connecting" | "waiting" | "live" | "ended" | "failed";

/** Problems worth telling the person about; worded by the screen (messages.live.notices). */
export type RoomNotice =
  | "media"
  | "reconnecting"
  | "failed"
  | "duplicate"
  | "lost"
  | "signed-out"
  | "not-allowed"
  | "unavailable";

export interface RoomState {
  status: RoomStatus;
  /** Learners watching. */
  viewers: number;
  elapsedSeconds: number;
  /** True once `attachVideo` has a camera track to show. */
  hasVideo: boolean;
  /** True only in the offline mock, which shows a still photo instead of a camera. */
  standInPhoto: boolean;
  /** True while the cook is talking. */
  speaking: boolean;
  /** The cook's own microphone and camera; always false for learners. */
  microphoneOn: boolean;
  cameraOn: boolean;
  handRaised: boolean;
  /** Browsers block sound until a tap: show a button that calls `enableAudio`. */
  needsAudioTap: boolean;
  /**
   * A short message for the person, as a code the screen words in the interface language
   * (messages.live.notices); null when all is well.
   */
  notice: RoomNotice | null;
  /** Caption languages learners are using, as language codes. */
  captionLanguages: readonly string[];
}

export interface RoomConnection {
  /** Calls `listener` with the current state, then after every change. Returns unsubscribe. */
  subscribe(listener: (state: RoomState) => void): () => void;
  /** Shows the cook's camera in `element`. Returns a function that detaches it. */
  attachVideo(element: HTMLVideoElement): () => void;
  /** Cook only. */
  setMicrophone(on: boolean): void;
  /** Cook only. */
  setCamera(on: boolean): void;
  setHandRaised(raised: boolean): void;
  /** Allows sound. Call it from a tap or click. */
  enableAudio(): Promise<void>;
  /** Cook only: ends the class for everyone. Rejects if it could not. */
  endClass(): Promise<void>;
  /** Leaves the room; the class carries on. */
  leave(): void;
}

export type InitialMedia = {
  microphoneOn?: boolean;
  cameraOn?: boolean;
};

export interface VideoRoom {
  /**
   * Only the cook publishes video and audio. Learners watch: their access token must not
   * allow publishing, so the rule holds even if the screen is bypassed.
   */
  join(classId: string, role: RoomRole, initialMedia?: InitialMedia): RoomConnection;
}
