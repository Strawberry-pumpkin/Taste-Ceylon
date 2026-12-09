"use client";

import { useId, useState, type FormEvent } from "react";
import { useLang, useMessages } from "@/lib/i18n/client";
import { fill, languageName } from "@/lib/i18n/format";
import { liveQuestions } from "@/lib/services/client";

// TODO(design): the screen guide does not show this tab; confirm the layout in the prototype.

/** TODO(product): confirm the question length limit. */
const MAX_LENGTH = 200;

type AskPanelProps = {
  classId: string;
  /** Language the learner is reading, used as the question's language. */
  lang: string;
  cookName: string;
  /** The cook's language, named in the interface language. */
  spoken: string;
  sent: readonly string[];
  onSent: (question: string) => void;
};

export function AskPanel({ classId, lang, cookName, spoken, sent, onSent }: AskPanelProps) {
  const t = useMessages().live.ask;
  const uiLang = useLang();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const inputId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const question = text.trim();
    if (!question || status === "sending") return;
    setStatus("sending");
    try {
      await liveQuestions.ask(classId, question, lang);
      onSent(question);
      setText("");
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor={inputId} className="text-sm font-semibold">
          {fill(t.label, { name: cookName })}
        </label>
        <input
          id={inputId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={MAX_LENGTH}
          dir="auto"
          autoComplete="off"
          enterKeyHint="send"
          placeholder={fill(t.placeholder, { language: languageName(lang, uiLang) })}
          className="h-13 w-full min-w-0 rounded-r1 border border-live-line bg-live-surface px-4 text-base placeholder:text-live-mute"
        />
        <button
          type="submit"
          disabled={!text.trim() || status === "sending"}
          className="h-13 rounded-btn bg-on-dark text-base font-semibold text-ink disabled:opacity-60"
        >
          {status === "sending" ? t.sending : t.send}
        </button>
        <p className="text-cap text-live-mute">{fill(t.translatedInto, { language: spoken })}</p>
        {status === "error" ? (
          <p role="alert" className="text-sm">
            {t.failed}
          </p>
        ) : null}
      </form>

      <ul aria-label={t.sentList} aria-live="polite" className="mt-3 flex flex-col gap-2">
        {sent.toReversed().map((question, i) => (
          <li key={sent.length - i} className="rounded-r1 bg-live-surface p-3.5">
            <p dir="auto" className="break-words">
              {question}
            </p>
            <p className="text-cap text-live-mute">{t.sent}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
