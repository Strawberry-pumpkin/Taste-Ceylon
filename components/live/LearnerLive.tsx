"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CaptionBar } from "@/components/CaptionBar";
import { IngredientRow } from "@/components/IngredientRow";
import { GlobeIcon, HandIcon, PhoneIcon } from "@/components/layout/icons";
import { IconButton } from "@/components/ui/IconButton";
import { Segmented } from "@/components/ui/Segmented";
import type { LiveClass } from "@/content/classes";
import { getLanguage } from "@/content/languages";
import { useShowOriginal } from "@/lib/caption-prefs";
import { useLanguage } from "@/lib/use-language";
import { AskPanel } from "./AskPanel";
import { CaptionLanguageSheet } from "./CaptionLanguageSheet";
import { useCaptions, useLiveRoom } from "./hooks";
import { LiveScreen } from "./LiveScreen";
import { LiveStage } from "./LiveStage";
import { TranscriptPanel } from "./TranscriptPanel";

// TODO(i18n): strings go through the i18n layer once it exists.
// Learners watch only: no microphone or camera, although the screen guide draws both buttons.
// TODO(product): the cook's screen does not show raised hands yet; confirm how they should.

const TABS = [
  { value: "transcript", label: "Transcript" },
  { value: "ingredients", label: "Ingredients" },
  { value: "ask", label: "Ask the chef" },
] as const;

type Tab = (typeof TABS)[number]["value"];

export function LearnerLive({ liveClass }: { liveClass: LiveClass }) {
  const router = useRouter();
  const { state, connection } = useLiveRoom(liveClass.id, "learner");
  const [language, setLang] = useLanguage();
  const lang = language.code;
  const [showOriginal, setShowOriginal] = useShowOriginal();
  const lines = useCaptions(liveClass.id, lang);
  const [tab, setTab] = useState<Tab>("transcript");
  const [choosingLanguage, setChoosingLanguage] = useState(false);
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const [sent, setSent] = useState<readonly string[]>([]);

  const spoken = getLanguage(liveClass.spokenLanguage).english;
  const cookFirstName = liveClass.cook.name.split(" ")[0];
  const latestOriginal = lines.findLast((l) => l.original)?.original;
  const latestTranslation = lines.findLast((l) => l.translation)?.translation;
  const panelProps = (value: Tab) => ({
    id: `live-panel-${value}`,
    role: "tabpanel",
    "aria-labelledby": `live-tab-${value}`,
    hidden: tab !== value,
    className: "mt-3",
  });

  return (
    <>
      <LiveScreen
        title={`Live class: ${liveClass.title}`}
        stage={
          <LiveStage
            state={state}
            connection={connection}
            speaker={{
              label: liveClass.cook.name,
              name: liveClass.cook.name,
              language: spoken,
              speaking: state.speaking,
            }}
            onEnableAudio={() => void connection.current?.enableAudio()}
            action={
              // The pill looks 32 px tall; the ::after area makes the tap target 44 px.
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Caption language: ${language.english}`}
                onClick={() => setChoosingLanguage(true)}
                className="glass-caption relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-badge px-2.5 text-cap font-semibold after:absolute after:-inset-1.5"
              >
                <GlobeIcon className="size-4" />
                <span lang={language.code} dir={language.dir} className={language.font}>
                  {language.name}
                </span>
              </button>
            }
            captions={
              <CaptionBar
                original={showOriginal || !latestTranslation ? latestOriginal : undefined}
                translation={latestTranslation}
              />
            }
          />
        }
        controls={
          <>
            <IconButton
              label="Raise your hand"
              aria-pressed={state.handRaised}
              tone={state.handRaised ? "on" : "off"}
              onClick={() => connection.current?.setHandRaised(!state.handRaised)}
            >
              <HandIcon className="size-5" />
            </IconButton>
            <IconButton
              label="Leave class"
              tone="danger"
              onClick={() => router.push(`/classes/${liveClass.id}`)}
            >
              <PhoneIcon className="size-5" />
            </IconButton>
          </>
        }
        panel={
          <>
            <Segmented
              tone="dark"
              label="Class panels"
              idPrefix="live"
              options={TABS}
              value={tab}
              onChange={setTab}
            />
            {/* All panels stay mounted, so a half-written question survives a tab switch. */}
            <div {...panelProps("transcript")}>
              <TranscriptPanel
                lines={lines}
                spoken={spoken}
                showOriginal={showOriginal}
                onShowOriginal={setShowOriginal}
              />
            </div>

            <div {...panelProps("ingredients")}>
              {liveClass.ingredients ? (
                <ul className="flex flex-col gap-2">
                  {liveClass.ingredients.map(({ amount, item }) => (
                    <li key={item}>
                      <IngredientRow
                        tone="dark"
                        amount={amount}
                        item={item}
                        checked={ticked.includes(item)}
                        onToggle={() =>
                          setTicked((now) =>
                            now.includes(item) ? now.filter((n) => n !== item) : [...now, item],
                          )
                        }
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-r1 bg-live-surface p-3.5 text-sm text-live-mute">
                  No ingredient list for this class yet.
                </p>
              )}
            </div>

            <div {...panelProps("ask")}>
              <AskPanel
                classId={liveClass.id}
                lang={lang}
                cookName={cookFirstName}
                spoken={spoken}
                sent={sent}
                onSent={(question) => setSent((now) => [...now, question])}
              />
            </div>
          </>
        }
      />
      <CaptionLanguageSheet
        open={choosingLanguage}
        onClose={() => setChoosingLanguage(false)}
        value={lang}
        onChange={setLang}
      />
    </>
  );
}
