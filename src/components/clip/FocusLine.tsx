"use client";

import type { Segment } from "@/lib/types";
import WordText from "@/components/WordText";
import { visibleTranslation } from "@/lib/pipeline/translate-map";

interface Props {
  segment: Segment | null;
  showTranslation: boolean;
  currentTime: number;
  onWordClick?: (time: number) => void;
}

export default function FocusLine({
  segment,
  showTranslation,
  currentTime,
  onWordClick,
}: Props) {
  return (
    <div className="focus">
      <div className="focus-en">
        {segment ? (
          <WordText
            text={segment.text}
            segmentStart={segment.start_time}
            segmentEnd={segment.end_time}
            words={segment.words}
            currentTime={currentTime}
            onWordClick={onWordClick}
            playedClassName="clip-word-played"
            unplayedClassName="clip-word-unplayed"
          />
        ) : null}
      </div>
      <div className={"focus-ko" + (showTranslation ? "" : " is-hidden")}>
        {visibleTranslation(segment?.translation) ?? ""}
      </div>
    </div>
  );
}
