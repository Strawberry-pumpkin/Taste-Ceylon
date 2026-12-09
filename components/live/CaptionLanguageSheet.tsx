"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/layout/icons";
import { Sheet } from "@/components/ui/Sheet";
import { CAPTION_LANGUAGES } from "@/content/languages";
import { useMessages } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n/format";

type CaptionLanguageSheetProps = {
  open: boolean;
  onClose: () => void;
  value: string;
  onChange: (code: string) => void;
};

export function CaptionLanguageSheet({
  open,
  onClose,
  value,
  onChange,
}: CaptionLanguageSheetProps) {
  const t = useMessages().language;
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLocaleLowerCase();
  const matches = CAPTION_LANGUAGES.filter((l) =>
    `${l.name} ${l.english}`.toLocaleLowerCase().includes(wanted),
  );

  function close() {
    setQuery("");
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={t.captionLanguage}
      description={t.captionDescription}
      tall
    >
      {/* Stays in view while the list scrolls. The padding keeps its focus ring whole. */}
      <div className="sticky top-0 bg-sand py-1.5">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t.search}
          placeholder={t.search}
          className="h-13 w-full rounded-r1 border border-line bg-card px-4 text-base placeholder:text-mute"
        />
      </div>
      <ul>
        {matches.map((language) => {
          const selected = language.code === value;
          return (
            <li key={language.code}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  onChange(language.code);
                  close();
                }}
                className="flex min-h-13 w-full items-center justify-between gap-3 rounded-r1 py-1.5 text-start"
              >
                <span className="min-w-0">
                  <span
                    lang={language.code}
                    dir={language.dir}
                    className={`block font-semibold ${language.font ?? ""}`}
                  >
                    {language.name}
                  </span>
                  <span className="block text-cap text-mute">{language.english}</span>
                </span>
                {selected ? <CheckIcon className="size-5 shrink-0 text-leaf-done" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {matches.length === 0 ? (
        <p role="status" className="py-4 text-sm text-mute">
          {fill(t.noMatch, { query: query.trim() })}
        </p>
      ) : null}
    </Sheet>
  );
}
