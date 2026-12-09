"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CaptionBar } from "@/components/CaptionBar";
import { IngredientRow } from "@/components/IngredientRow";
import { GlobeIcon, HandIcon, PhoneIcon } from "@/components/layout/icons";
import { IconButton } from "@/components/ui/IconButton";
import { Segmented } from "@/components/ui/Segmented";
import type { LiveClass } from "@/content/classes";
import { useLang, useMessages } from "@/lib/i18n/client";
import { fill, languageName } from "@/lib/i18n/format";
import { useShowOriginal } from "@/lib/caption-prefs";
import { useCaptionLanguage } from "@/lib/use-language";
import { AskPanel } from "./AskPanel";
import { CaptionLanguageSheet } from "./CaptionLanguageSheet";
import { useCaptions, useLiveRoom } from "./hooks";
import { LiveScreen } from "./LiveScreen";
import { LiveStage } from "./LiveStage";
import { TranscriptPanel } from "./TranscriptPanel";

// Learners watch only: no microphone or camera, although the screen guide draws both buttons.
// TODO(product): the cook's screen does not show raised hands yet; confirm how they should.

const TAB_VALUES = ["transcript", "ingredients", "ask"] as const;

type Tab = (typeof TAB_VALUES)[number];

export function LearnerLive({ liveClass }: { liveClass: LiveClass }) {
  const messages = useMessages();
  const t = messages.live;
  const uiLang = useLang();
  const tabs = TAB_VALUES.map((value) => ({ value, label: t.tabs[value] }));
  const router = useRouter();
  const { state, connection } = useLiveRoom(liveClass.id, "learner");
  const [language, setLang] = useCaptionLanguage();
  const lang = language.code;
  const [showOriginal, setShowOriginal] = useShowOriginal();
  const lines = useCaptions(liveClass.id, lang);
  const [tab, setTab] = useState<Tab>("transcript");
  const [choosingLanguage, setChoosingLanguage] = useState(false);
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const [sent, setSent] = useState<readonly string[]>([]);

  const spoken = languageName(liveClass.spokenLanguage, uiLang);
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
        title={fill(t.title, { title: liveClass.title })}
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
                aria-label={fill(messages.language.captionCurrent, {
                  name: languageName(language.code, uiLang),
                })}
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
              label={t.raiseHand}
              aria-pressed={state.handRaised}
              tone={state.handRaised ? "on" : "off"}
              onClick={() => connection.current?.setHandRaised(!state.handRaised)}
            >
              <HandIcon className="size-5" />
            </IconButton>
            <IconButton
              label={t.leave}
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
              label={t.panels}
              idPrefix="live"
              options={tabs}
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
                  {t.noIngredients}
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
