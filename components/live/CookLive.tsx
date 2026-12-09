"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CaptionBar } from "@/components/CaptionBar";
import {
  MicIcon,
  MicOffIcon,
  PhoneIcon,
  VideoIcon,
  VideoOffIcon,
} from "@/components/layout/icons";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import type { LiveClass } from "@/content/classes";
import { getLanguage } from "@/content/languages";
import { liveQuestions } from "@/lib/services/client";
import type { Question } from "@/lib/services/live-questions";
import { useCaptions, useLiveRoom } from "./hooks";
import { LiveScreen } from "./LiveScreen";
import { LiveStage } from "./LiveStage";
import { useMessages } from "@/lib/i18n/client";

// TODO(i18n): strings go through the i18n layer once it exists.

type CookPhase = "preview" | "countdown" | "live";

const COUNTDOWN_SECONDS = 3;

export function CookLive({ liveClass }: { liveClass: LiveClass }) {
  // The cook screen is still English; room notices are shared with the learner screen.
  const notices = useMessages().live.notices;
  const router = useRouter();
  const [phase, setPhase] = useState<CookPhase>("preview");
  const [previewMic, setPreviewMic] = useState(true);
  const [previewCam, setPreviewCam] = useState(true);
  const [previewBlocked, setPreviewBlocked] = useState(false);
  const [confirmGoLive, setConfirmGoLive] = useState(false);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);

  const previewVideoRef = useRef<HTMLVideoElement>(null);

  const { state, connection } = useLiveRoom(liveClass.id, "cook", phase === "live", {
    microphoneOn: previewMic,
    cameraOn: previewCam,
  });

  // The cook sees their own words with the English captions under them.
  const lines = useCaptions(liveClass.id, "en");
  const [questions, setQuestions] = useState<readonly Question[]>([]);
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const [ending, setEnding] = useState<"idle" | "busy" | "error">("idle");

  useEffect(() => liveQuestions.subscribe(liveClass.id, setQuestions), [liveClass.id]);

  // Local camera preview while in the green room / countdown.
  useEffect(() => {
    if (phase === "live" || !previewCam) {
      if (previewVideoRef.current) previewVideoRef.current.srcObject = null;
      return;
    }

    let cancelled = false;
    let stream: MediaStream | undefined;

    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: false })
      .then((media) => {
        if (cancelled) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = media;
        setPreviewBlocked(false);
        if (previewVideoRef.current) {
          previewVideoRef.current.srcObject = media;
        }
      })
      .catch(() => {
        if (!cancelled) setPreviewBlocked(true);
      });

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [phase, previewCam]);

  // 3-2-1 countdown before joining the LiveKit room and marking the class live.
  useEffect(() => {
    if (phase !== "countdown") return;
    const timer = setTimeout(() => {
      if (countdown <= 1) setPhase("live");
      else setCountdown((c) => c - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [phase, countdown]);

  const spoken = getLanguage(liveClass.spokenLanguage);
  const latestOriginal = lines.findLast((l) => l.original)?.original;
  const latestTranslation = lines.findLast((l) => l.translation)?.translation;

  const isLive = phase === "live";
  const over = isLive && state.status === "ended";
  const failed = isLive && state.status === "failed";
  const stopped = over || failed;
  const ready = isLive && state.status === "live";
  const micOn = isLive ? state.microphoneOn : previewMic;
  const camOn = isLive ? state.cameraOn : previewCam;
  const languages = state.captionLanguages.map((code) => getLanguage(code).english).join(", ");

  function startCountdown() {
    setConfirmGoLive(false);
    setCountdown(COUNTDOWN_SECONDS);
    setPhase("countdown");
  }

  function cancelCountdown() {
    setPhase("preview");
    setCountdown(COUNTDOWN_SECONDS);
  }

  async function endClass() {
    setEnding("busy");
    try {
      await connection.current?.endClass();
      setEnding("idle");
      setConfirmingEnd(false);
      router.push("/studio");
    } catch {
      setEnding("error");
    }
  }

  const stage = isLive ? (
    <LiveStage
      state={state}
      connection={connection}
      speaker={{
        label: "You",
        name: liveClass.cook.name,
        language: spoken.english,
        speaking: state.speaking,
        micOff: !state.microphoneOn,
      }}
      captions={<CaptionBar original={latestOriginal} translation={latestTranslation} />}
    />
  ) : (
    <section
      aria-label="Camera preview"
      className="relative aspect-(--live-video-ratio) w-full shrink-0 overflow-hidden bg-live-surface desk:aspect-auto desk:min-h-0 desk:flex-1"
    >
      {previewCam && !previewBlocked ? (
        <video
          ref={previewVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-live-mute">
          {previewBlocked
            ? "Camera permission is blocked or unavailable. You can still go live with audio or allow camera access."
            : "Camera is off"}
        </p>
      )}

      <div className="absolute inset-x-3 top-[calc(env(safe-area-inset-top)+var(--s2))] flex items-center justify-between gap-2 desk:top-3">
        <span className="glass-caption inline-flex h-8 items-center rounded-badge px-2.5 text-cap font-semibold">
          {phase === "countdown" ? "Starting…" : "Preview — not live yet"}
        </span>
      </div>

      {phase === "countdown" ? (
        <div
          aria-live="assertive"
          className="absolute inset-0 grid place-items-center bg-live-bg/70 backdrop-blur-xs"
        >
          <div className="flex flex-col items-center gap-2 text-center">
            <p className="text-sm font-semibold text-live-mute">Going live in</p>
            <p className="text-display font-bold tabular-nums text-on-dark desk:text-display-desk">
              {countdown}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );

  return (
    <>
      <LiveScreen
        title={`Teaching live: ${liveClass.title}`}
        stage={stage}
        controls={
          <>
            <IconButton
              label={micOn ? "Turn microphone off" : "Turn microphone on"}
              aria-pressed={micOn}
              disabled={isLive ? !ready : phase === "countdown"}
              tone={micOn ? "on" : "off"}
              onClick={() => {
                if (isLive) connection.current?.setMicrophone(!state.microphoneOn);
                else setPreviewMic((v) => !v);
              }}
            >
              {micOn ? <MicIcon className="size-5" /> : <MicOffIcon className="size-5" />}
            </IconButton>
            <IconButton
              label={camOn ? "Turn camera off" : "Turn camera on"}
              aria-pressed={camOn}
              disabled={isLive ? !ready : phase === "countdown"}
              tone={camOn ? "on" : "off"}
              onClick={() => {
                if (isLive) connection.current?.setCamera(!state.cameraOn);
                else setPreviewCam((v) => !v);
              }}
            >
              {camOn ? <VideoIcon className="size-5" /> : <VideoOffIcon className="size-5" />}
            </IconButton>
            <IconButton
              label={
                !isLive
                  ? "Back to chef studio"
                  : stopped
                    ? "Back to chef studio"
                    : "End class"
              }
              aria-haspopup={isLive && !stopped ? "dialog" : undefined}
              tone="danger"
              onClick={() => {
                if (!isLive || stopped) router.push("/studio");
                else setConfirmingEnd(true);
              }}
            >
              <PhoneIcon className="size-5" />
            </IconButton>
          </>
        }
        panel={
          !isLive ? (
            <div className="space-y-4">
              <div className="rounded-r1 bg-live-surface p-4 space-y-2">
                <p className="text-h2 text-on-dark">{liveClass.title}</p>
                <p className="text-sm text-live-mute">
                  Teaching in {spoken.english}. Students will see live translated captions once you
                  start.
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-cap text-live-mute">
                  <span className="rounded-tag bg-live-bg px-2.5 py-1">
                    Mic: {previewMic ? "On" : "Muted"}
                  </span>
                  <span className="rounded-tag bg-live-bg px-2.5 py-1">
                    Camera: {previewCam ? "On" : "Off"}
                  </span>
                </div>
              </div>

              {phase === "preview" ? (
                <div className="flex flex-col gap-2">
                  <Button variant="primary" onClick={() => setConfirmGoLive(true)}>
                    Go live
                  </Button>
                  <Button variant="outline" onClick={() => router.push("/studio")}>
                    Back to chef studio
                  </Button>
                </div>
              ) : (
                <Button variant="outline" onClick={cancelCountdown}>
                  Cancel countdown
                </Button>
              )}
            </div>
          ) : (
            <>
              <div role="status" className="rounded-r1 bg-live-surface p-3.5">
                <p className="font-semibold">
                  {over
                    ? "This class has ended"
                    : failed
                      ? "You're not connected"
                      : !ready
                        ? "Connecting…"
                        : state.microphoneOn
                          ? `You're speaking ${spoken.english}`
                          : "Your microphone is off"}
                </p>
                <p className="text-cap text-live-mute">
                  {over
                    ? "Students can no longer see or hear you."
                    : failed
                      ? (state.notice ? notices[state.notice] : "Reload the page to try again.")
                      : !ready
                        ? "Setting up your camera and microphone."
                        : !state.microphoneOn
                          ? "Students can't hear you or get new captions."
                          : languages
                            ? `Translating live for ${state.viewers} students into ${languages}`
                            : `${state.viewers} watching. Live captions aren't connected yet.`}
                </p>
              </div>

              <h2 className="mt-4 mb-2 text-base font-bold">Questions, translated for you</h2>
              {questions.length === 0 ? (
                <p className="rounded-r1 bg-live-surface p-3.5 text-sm text-live-mute">
                  No questions yet.
                </p>
              ) : (
                <ul aria-live="polite" className="flex flex-col gap-2">
                  {questions.map((q) => (
                    <li key={q.id} className="rounded-r1 bg-live-surface p-3.5 break-words">
                      <p
                        lang={q.translated ? spoken.code : q.fromLang}
                        dir="auto"
                        className={`font-bold ${
                          (q.translated ? spoken.font : getLanguage(q.fromLang).font) ?? ""
                        }`}
                      >
                        {q.translated ?? q.original}
                      </p>
                      {q.translated ? (
                        <p className="text-cap text-live-mute">
                          {getLanguage(q.fromLang).english}:{" "}
                          <bdi lang={q.fromLang}>{q.original}</bdi>
                          {q.english && q.fromLang !== "en" ? ` · ${q.english}` : null}
                        </p>
                      ) : (
                        <p className="text-cap text-live-mute">
                          {getLanguage(q.fromLang).english} · not translated yet
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )
        }
      />

      <Sheet
        open={confirmGoLive}
        onClose={() => setConfirmGoLive(false)}
        title="Ready to go live?"
        description={`Students waiting for "${liveClass.title}" will see and hear you after a 3-second countdown.`}
      >
        <div className="mt-3 rounded-r1 bg-chip px-3.5 py-2.5 text-sm text-ink">
          <p>
            Microphone: <span className="font-semibold">{previewMic ? "On" : "Muted"}</span> ·
            Camera: <span className="font-semibold">{previewCam ? "On" : "Off"}</span>
          </p>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <Button variant="primary" onClick={startCountdown}>
            Start countdown
          </Button>
          <Button variant="outline" onClick={() => setConfirmGoLive(false)}>
            Not yet
          </Button>
        </div>
      </Sheet>

      <Sheet
        open={confirmingEnd}
        onClose={() => setConfirmingEnd(false)}
        title="End class for everyone?"
        // TODO(product): confirm the wording; recordings are kept 7 days (privacy policy).
        description="Students leave the live class. This can't be undone."
      >
        <div className="mt-4 flex flex-col gap-2">
          <Button variant="danger" disabled={ending === "busy"} onClick={endClass}>
            {ending === "busy" ? "Ending…" : "End class"}
          </Button>
          <Button variant="outline" onClick={() => setConfirmingEnd(false)}>
            Keep teaching
          </Button>
          {ending === "error" ? (
            <p role="alert" className="text-sm text-alert">
              The class didn’t end. Check your connection and try again.
            </p>
          ) : null}
        </div>
      </Sheet>
    </>
  );
}
