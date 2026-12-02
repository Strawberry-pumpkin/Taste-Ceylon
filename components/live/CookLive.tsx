"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CaptionBar } from "@/components/CaptionBar";
import { MicIcon, PhoneIcon, VideoIcon } from "@/components/layout/icons";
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

// TODO(i18n): strings go through the i18n layer once it exists.

export function CookLive({ liveClass }: { liveClass: LiveClass }) {
  const router = useRouter();
  const { state, connection } = useLiveRoom(liveClass.id, "cook");
  // The cook sees their own words with the English captions under them.
  const lines = useCaptions(liveClass.id, "en");
  const [questions, setQuestions] = useState<readonly Question[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [ending, setEnding] = useState<"idle" | "busy" | "error">("idle");

  useEffect(() => liveQuestions.subscribe(liveClass.id, setQuestions), [liveClass.id]);

  const spoken = getLanguage(liveClass.spokenLanguage);
  const latest = lines.at(-1);
  const over = state.status === "ended";
  const failed = state.status === "failed";
  const stopped = over || failed;
  const ready = state.status === "live";
  const languages = state.captionLanguages.map((code) => getLanguage(code).english).join(", ");

  async function endClass() {
    setEnding("busy");
    try {
      await connection.current?.endClass();
      setEnding("idle");
      setConfirming(false);
      router.push("/studio");
    } catch {
      setEnding("error");
    }
  }

  return (
    <>
      <LiveScreen
        title={`Teaching live: ${liveClass.title}`}
        stage={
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
            captions={<CaptionBar original={latest?.original} translation={latest?.translation} />}
          />
        }
        controls={
          <>
            <IconButton
              label="Your microphone"
              aria-pressed={state.microphoneOn}
              disabled={!ready}
              tone={state.microphoneOn ? "on" : "off"}
              onClick={() => connection.current?.setMicrophone(!state.microphoneOn)}
            >
              <MicIcon className="size-5" />
            </IconButton>
            <IconButton
              label="Your camera"
              aria-pressed={state.cameraOn}
              disabled={!ready}
              tone={state.cameraOn ? "on" : "off"}
              onClick={() => connection.current?.setCamera(!state.cameraOn)}
            >
              <VideoIcon className="size-5" />
            </IconButton>
            <IconButton
              label={stopped ? "Back to chef studio" : "End class"}
              aria-haspopup={stopped ? undefined : "dialog"}
              tone="danger"
              onClick={() => (stopped ? router.push("/studio") : setConfirming(true))}
            >
              <PhoneIcon className="size-5" />
            </IconButton>
          </>
        }
        panel={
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
                    ? (state.notice ?? "Reload the page to try again.")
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
                        {getLanguage(q.fromLang).english}: <bdi lang={q.fromLang}>{q.original}</bdi>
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
        }
      />
      <Sheet
        open={confirming}
        onClose={() => setConfirming(false)}
        title="End class for everyone?"
        // TODO(product): confirm the wording; recordings are kept 7 days (privacy policy).
        description="Students leave the live class. This can't be undone."
      >
        <div className="mt-4 flex flex-col gap-2">
          <Button variant="danger" disabled={ending === "busy"} onClick={endClass}>
            {ending === "busy" ? "Ending…" : "End class"}
          </Button>
          <Button variant="outline" onClick={() => setConfirming(false)}>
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
