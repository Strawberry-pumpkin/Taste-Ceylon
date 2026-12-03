import type { Room, VideoTrack } from "livekit-client";
import { endLiveClassAction, getJoinTokenAction } from "@/lib/actions/live";
import { CAPTION_TOPIC, decodeCaption } from "@/lib/livekit/captions";
import type { RoomConnection, RoomState, VideoRoom } from "../video-room";
import { clearRoomCaptions, publishRoomCaption } from "./caption-bus";

// Real video through LiveKit. Browser only: it loads livekit-client when a class is joined,
// so the mock mode and every other page never download it.

const MESSAGES = {
  media: "Camera or microphone is blocked or missing. Allow access, then tap its button.",
  reconnecting: "Connection lost. Reconnecting…",
  failed: "Couldn't join the class. Check your connection and reload the page.",
  duplicate: "You joined this class somewhere else.",
  lost: "Connection lost. Reload the page to rejoin.",
  "signed-out": "Sign in to join the class.",
  "not-allowed": "You can't join this class.",
  unavailable: "Live video isn't available right now.",
} as const;

export const livekitVideoRoom: VideoRoom = {
  join(classId, role, initialMedia) {
    const isCook = role === "cook";
    const startMic = initialMedia?.microphoneOn ?? true;
    const startCam = initialMedia?.cameraOn ?? true;
    let state: RoomState = {
      status: "connecting",
      viewers: 0,
      elapsedSeconds: 0,
      hasVideo: false,
      standInPhoto: false,
      speaking: false,
      microphoneOn: false,
      cameraOn: false,
      handRaised: false,
      needsAudioTap: false,
      notice: null,
      captionLanguages: [], // filled in once live captions are connected
    };
    const listeners = new Set<(next: RoomState) => void>();
    const videoElements = new Set<HTMLVideoElement>();
    let room: Room | undefined;
    let lk: typeof import("livekit-client") | undefined;
    let videoTrack: VideoTrack | undefined;
    let audioHost: HTMLElement | undefined;
    // LiveKit detaches a track's elements itself when it ends, so we remove them ourselves.
    const audioElements = new Map<object, HTMLMediaElement>();
    let cookJoinedAt: Date | undefined;
    let clock: ReturnType<typeof setInterval> | undefined;
    let wakeLock: WakeLockSentinel | undefined;
    let closed = false;

    function update(change: Partial<RoomState>) {
      const keys = Object.keys(change) as (keyof RoomState)[];
      if (keys.every((key) => Object.is(state[key], change[key]))) return; // nothing changed
      state = { ...state, ...change };
      listeners.forEach((listener) => listener(state));
    }

    /** `ended` and `failed` are final: later events must not bring the class back. */
    const isFinal = () => state.status === "ended" || state.status === "failed";

    function setVideoTrack(track: VideoTrack | undefined) {
      if (videoTrack && videoTrack !== track) videoElements.forEach((el) => videoTrack?.detach(el));
      videoTrack = track;
      if (track) videoElements.forEach((el) => track.attach(el));
      update({ hasVideo: Boolean(track) });
    }

    /** Who is here: the cook is whoever may publish; everyone else is a viewer. */
    function syncPeople() {
      if (!room || isFinal()) return;
      const remote = [...room.remoteParticipants.values()];
      const cook = isCook ? room.localParticipant : remote.find((p) => p.permissions?.canPublish);
      cookJoinedAt = cook?.joinedAt;
      const viewers = [room.localParticipant, ...remote].filter((p) => !p.permissions?.canPublish);
      update({ viewers: viewers.length, status: cook ? "live" : "waiting" });
    }

    /** The cook's own camera and microphone state, and their camera as the preview. */
    function syncLocal() {
      if (!room || !lk) return;
      const local = room.localParticipant;
      update({ microphoneOn: local.isMicrophoneEnabled, cameraOn: local.isCameraEnabled });
      setVideoTrack(local.getTrackPublication(lk.Track.Source.Camera)?.videoTrack);
    }

    /** One switch at a time: a tap during the first permission prompt must not race it. */
    let publishing: Promise<void> = Promise.resolve();
    function publish(kind: "microphone" | "camera", on: boolean) {
      publishing = publishing.then(() => switchDevice(kind, on));
      return publishing;
    }

    async function switchDevice(kind: "microphone" | "camera", on: boolean) {
      if (!room) return;
      try {
        if (kind === "microphone") await room.localParticipant.setMicrophoneEnabled(on);
        else await room.localParticipant.setCameraEnabled(on);
        if (state.notice === MESSAGES.media) update({ notice: null });
      } catch {
        update({ notice: MESSAGES.media });
      }
      syncLocal();
    }

    /** Keeps the cook's phone awake while teaching. */
    async function holdScreenAwake() {
      try {
        wakeLock = await navigator.wakeLock?.request("screen");
      } catch {
        // Not supported, or the page is hidden: the cook can still teach.
      }
    }
    // Browsers drop the lock when the page is hidden, so take it again on return.
    const onVisible = () => {
      if (document.visibilityState === "visible" && (!wakeLock || wakeLock.released)) {
        void holdScreenAwake();
      }
    };

    function wire(connected: Room, library: typeof import("livekit-client")) {
      const { RoomEvent, DisconnectReason, Track } = library;

      connected
        .on(RoomEvent.ParticipantConnected, syncPeople)
        .on(RoomEvent.ParticipantDisconnected, syncPeople)
        .on(RoomEvent.ActiveSpeakersChanged, (speakers) =>
          update({ speaking: speakers.some((p) => p.permissions?.canPublish) }),
        )
        .on(RoomEvent.AudioPlaybackStatusChanged, () =>
          update({ needsAudioTap: !connected.canPlaybackAudio }),
        )
        .on(RoomEvent.Reconnecting, () => update({ notice: MESSAGES.reconnecting }))
        .on(RoomEvent.Reconnected, () => {
          update({ notice: null });
          syncPeople();
        })
        .on(RoomEvent.DataReceived, (payload, _participant, _kind, topic) => {
          if (topic !== CAPTION_TOPIC) return;
          const caption = decodeCaption(payload);
          if (caption) publishRoomCaption(classId, caption);
        })
        .on(RoomEvent.Disconnected, (reason) => {
          if (closed || isFinal()) return;
          if (reason === DisconnectReason.ROOM_DELETED || reason === DisconnectReason.PARTICIPANT_REMOVED) {
            update({ status: "ended", notice: null, speaking: false });
          } else if (reason === DisconnectReason.DUPLICATE_IDENTITY) {
            update({ status: "failed", notice: MESSAGES.duplicate, speaking: false });
          } else {
            update({ status: "failed", notice: MESSAGES.lost, speaking: false });
          }
        });

      if (isCook) {
        connected
          .on(RoomEvent.LocalTrackPublished, syncLocal)
          .on(RoomEvent.LocalTrackUnpublished, syncLocal);
      } else {
        connected
          .on(RoomEvent.TrackSubscribed, (track) => {
            if (track.kind === Track.Kind.Video) {
              setVideoTrack(track as VideoTrack);
            } else if (track.kind === Track.Kind.Audio) {
              const element = track.attach();
              audioElements.set(track, element);
              audioHost?.appendChild(element);
            }
            syncPeople();
          })
          .on(RoomEvent.TrackUnsubscribed, (track) => {
            if (track.kind === Track.Kind.Video && track === videoTrack) {
              setVideoTrack(undefined);
            } else if (track.kind === Track.Kind.Audio) {
              audioElements.get(track)?.remove();
              audioElements.delete(track);
            }
          });
      }
    }

    async function connect() {
      const grant = await getJoinTokenAction(classId, role);
      if (closed) return;
      if (!grant.ok) {
        update({ status: "failed", notice: MESSAGES[grant.error] });
        return;
      }

      const library = await import("livekit-client");
      if (closed) return;
      lk = library;
      const connected = new library.Room({
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: { resolution: library.VideoPresets.h720.resolution },
      });
      room = connected;
      audioHost = document.createElement("div");
      audioHost.hidden = true;
      document.body.appendChild(audioHost);
      wire(connected, library);

      try {
        await connected.connect(grant.url, grant.token);
      } catch {
        if (!closed) update({ status: "failed", notice: MESSAGES.failed });
        return;
      }
      if (closed) {
        void connected.disconnect();
        return;
      }

      update({ needsAudioTap: !isCook && !connected.canPlaybackAudio });
      syncPeople();
      clock = setInterval(() => {
        // Re-checking who is here each second also catches a cook whose permissions arrive
        // a moment after they connect.
        syncPeople();
        if (cookJoinedAt && !isFinal()) {
          update({ elapsedSeconds: Math.max(0, Math.floor((Date.now() - cookJoinedAt.getTime()) / 1000)) });
        }
      }, 1000);

      if (isCook) {
        document.addEventListener("visibilitychange", onVisible);
        void holdScreenAwake();
        if (startMic) await publish("microphone", true);
        if (startCam) await publish("camera", true);
      }
    }

    void connect().catch(() => {
      if (!closed) update({ status: "failed", notice: MESSAGES.failed });
    });

    const connection: RoomConnection = {
      subscribe(listener) {
        listeners.add(listener);
        listener(state);
        return () => listeners.delete(listener);
      },
      attachVideo(element) {
        videoElements.add(element);
        videoTrack?.attach(element);
        return () => {
          videoElements.delete(element);
          videoTrack?.detach(element);
        };
      },
      setMicrophone: (on) => {
        if (isCook) void publish("microphone", on);
      },
      setCamera: (on) => {
        if (isCook) void publish("camera", on);
      },
      setHandRaised: (handRaised) => update({ handRaised }), // TODO: tell the cook
      async enableAudio() {
        await room?.startAudio();
        update({ needsAudioTap: room ? !room.canPlaybackAudio : false });
      },
      async endClass() {
        const result = await endLiveClassAction(classId);
        if (!result.ok) throw new Error(result.error);
        update({ status: "ended", notice: null, speaking: false });
      },
      leave() {
        closed = true;
        if (clock) clearInterval(clock);
        document.removeEventListener("visibilitychange", onVisible);
        void wakeLock?.release().catch(() => {});
        videoElements.forEach((el) => videoTrack?.detach(el));
        audioHost?.remove();
        void room?.disconnect();
        clearRoomCaptions(classId);
        listeners.clear();
      },
    };
    return connection;
  },
};
