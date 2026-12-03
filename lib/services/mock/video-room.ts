import type { RoomState, VideoRoom } from "../video-room";

/** The design shows a class 12:35 in, with 12 watching (9 on the cook's screen). */
const START_SECONDS = 12 * 60 + 35;

/** Classes ended in this tab; reloading the page starts them again. */
const ended = new Set<string>();

/** No camera or network: the screen shows a still photo and the controls change local state. */
export const mockVideoRoom: VideoRoom = {
  join(classId, role) {
    const isCook = role === "cook";
    const isOver = ended.has(classId);
    let state: RoomState = {
      status: isOver ? "ended" : "live",
      viewers: isCook ? 9 : 12,
      elapsedSeconds: START_SECONDS,
      hasVideo: false,
      standInPhoto: true,
      speaking: !isOver && !isCook,
      microphoneOn: isCook,
      cameraOn: isCook,
      handRaised: false,
      needsAudioTap: false,
      notice: null,
      captionLanguages: ["en", "fr", "ja", "de", "ta", "ko"],
    };
    const listeners = new Set<(next: RoomState) => void>();

    function update(change: Partial<RoomState>) {
      state = { ...state, ...change };
      state.speaking = state.status === "live" && (!isCook || state.microphoneOn);
      listeners.forEach((listener) => listener(state));
    }

    const clock = setInterval(() => update({ elapsedSeconds: state.elapsedSeconds + 1 }), 1000);

    return {
      subscribe(listener) {
        listeners.add(listener);
        listener(state);
        return () => listeners.delete(listener);
      },
      attachVideo: () => () => {},
      setMicrophone: (microphoneOn) => {
        if (isCook) update({ microphoneOn });
      },
      setCamera: (cameraOn) => {
        if (isCook) update({ cameraOn });
      },
      setHandRaised: (handRaised) => update({ handRaised }),
      enableAudio: async () => {},
      async endClass() {
        ended.add(classId);
        clearInterval(clock);
        update({ status: "ended" });
      },
      leave() {
        clearInterval(clock);
        listeners.clear();
      },
    };
  },
};
