"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon } from "@/components/home/Icons";
import {
  TRANSLATION_LANGUAGE,
  TRANSLATION_LANGUAGE_OPTIONS,
  TRANSLATION_LANG_PREF_KEY,
} from "@/lib/pipeline/languages";

// Translation preference. Saved to localStorage and read as the default at
// upload time (migration 011 → jobs.target_lang). Audio is always English —
// this panel does not offer a source-language picker. A clip's target is
// fixed at upload; changing this only affects clips uploaded afterward.

const TRANSLATION_OPTIONS = TRANSLATION_LANGUAGE_OPTIONS;
const TRANSLATION_KEY = TRANSLATION_LANG_PREF_KEY;

function readPref(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function LanguagePanel() {
  // This panel only renders inside the (client-only) modal, so reading
  // localStorage in the lazy initializers is safe and avoids a set-state effect.
  const [translation, setTranslation] = useState<string>(() =>
    readPref(TRANSLATION_KEY, TRANSLATION_LANGUAGE),
  );
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(savedTimer.current), []);

  // The choice is saved as soon as it changes, so there is no Save button.
  function choose(next: string) {
    setTranslation(next);
    try {
      localStorage.setItem(TRANSLATION_KEY, next);
    } catch {
      /* ignore */
    }
    setSaved(true);
    window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSaved(false), 2200);
  }

  return (
    <div className="set-panel">
      <div className="set-field">
        <div className="set-field-label">Audio language</div>
        <p className="set-field-help">English. Clips are transcribed as English.</p>
      </div>

      <div className="set-field">
        <label htmlFor="translation-lang" className="set-field-label">
          Translation language
        </label>
        <p className="set-field-help">
          Used for line translations and phrase explanations in new clips.
          Existing clips keep their language.
        </p>
        <div className="set-save-row">
          <select
            id="translation-lang"
            className="set-select"
            value={translation}
            onChange={(e) => choose(e.target.value)}
          >
            {TRANSLATION_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <div className={"set-saved" + (saved ? " show" : "")} role="status">
            {saved ? (
              <>
                <CheckIcon /> Saved
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
