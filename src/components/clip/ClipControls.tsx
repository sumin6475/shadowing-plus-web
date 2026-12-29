"use client";

import { useEffect, useRef, useState } from "react";
import type { LoopMode } from "@/lib/types";
import { formatExportTime } from "@/lib/transcript-export";
import { NextIcon, PrevIcon, RecDotIcon, ReplayIcon, StopRecIcon } from "./Icons";

interface Props {
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  abActive: boolean;
  onToggleAB: () => void;
  loopMode: LoopMode;
  onToggleLoop: () => void;
  showTranslation: boolean;
  onToggleTranslation: () => void;
  speed: number;
  speeds: readonly number[];
  onSelectSpeed: (s: number) => void;
  isRecording: boolean;
  recordElapsedMs: number;
  recordBusy: boolean;
  onToggleRecord: () => void;
  recordError: string | null;
}

function formatSpeed(s: number): string {
  return s.toFixed(2).replace(/\.?0+$/, "") + "×";
}

function SpeedMenu({
  speed,
  speeds,
  onSelect,
}: {
  speed: number;
  speeds: readonly number[];
  onSelect: (s: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="speed-wrap" ref={wrapRef}>
      <button
        type="button"
        className={"ctl speed-btn" + (open ? " is-open" : "")}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title="Playback speed"
      >
        {formatSpeed(speed)}
        <svg
          className="speed-caret"
          width="9"
          height="6"
          viewBox="0 0 9 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M1 1l3.5 3.5L8 1" />
        </svg>
      </button>
      {open && (
        <div className="speed-menu" role="listbox">
          {speeds.map((s) => {
            const isActive = Math.abs(s - speed) < 0.001;
            return (
              <button
                key={s}
                type="button"
                role="option"
                aria-selected={isActive}
                className={"speed-opt" + (isActive ? " is-active" : "")}
                onClick={() => {
                  onSelect(s);
                  setOpen(false);
                }}
              >
                <span className="speed-opt-check" aria-hidden="true">
                  {isActive ? (
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2.5 6.2l2.4 2.4L9.8 3.5" />
                    </svg>
                  ) : null}
                </span>
                <span className="speed-opt-val">{formatSpeed(s)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ClipControls({
  onPrev,
  onNext,
  onReplay,
  abActive,
  onToggleAB,
  loopMode,
  onToggleLoop,
  showTranslation,
  onToggleTranslation,
  speed,
  speeds,
  onSelectSpeed,
  isRecording,
  recordElapsedMs,
  recordBusy,
  onToggleRecord,
  recordError,
}: Props) {
  return (
    <div className="controls">
      <div className="control-bar" role="toolbar">
        <button
          type="button"
          className="ctl ctl-icon"
          onClick={onPrev}
          title="Previous line (A)"
          aria-label="Previous line"
          aria-keyshortcuts="A"
        >
          <PrevIcon />
        </button>
        <button
          type="button"
          className="ctl primary"
          onClick={onReplay}
          title="Play this line again (S)"
          aria-keyshortcuts="S"
        >
          <ReplayIcon />
          <span>Replay line</span>
        </button>
        <button
          type="button"
          className="ctl ctl-icon"
          onClick={onNext}
          title="Next line (D)"
          aria-label="Next line"
          aria-keyshortcuts="D"
        >
          <NextIcon />
        </button>

        <div className="ctl-sep" />

        <button
          type="button"
          className={"ctl toggle" + (showTranslation ? " active" : "")}
          onClick={onToggleTranslation}
          aria-pressed={showTranslation}
          title={(showTranslation ? "Hide the translation" : "Show the translation") + " (T)"}
          aria-keyshortcuts="T"
        >
          Translation
        </button>
        <button
          type="button"
          className={"ctl toggle" + (abActive ? " active" : "")}
          onClick={onToggleAB}
          aria-pressed={abActive}
          title="Repeat a section: press once at the start and once at the end (R)"
          aria-keyshortcuts="R"
        >
          A–B repeat
        </button>
        <button
          type="button"
          className={"ctl toggle" + (loopMode !== "off" ? " active" : "")}
          onClick={onToggleLoop}
          aria-pressed={loopMode !== "off"}
          title="Loop the clip, then the current line, then off (L)"
          aria-keyshortcuts="L"
        >
          {loopMode === "sentence" ? "Loop line" : loopMode === "off" ? "Loop" : "Loop clip"}
        </button>

        <div className="ctl-sep" />

        <SpeedMenu speed={speed} speeds={speeds} onSelect={onSelectSpeed} />

        <div className="ctl-sep" />

        <button
          type="button"
          className={"ctl" + (isRecording ? " recording" : "")}
          onClick={onToggleRecord}
          disabled={recordBusy}
          aria-pressed={isRecording}
          title={isRecording ? "Stop recording" : "Record your voice"}
        >
          {isRecording ? (
            <>
              <span className="rec-dot" aria-hidden="true" />
              <StopRecIcon />
              <span>Stop</span>
              <span className="rec-elapsed">
                {formatExportTime(recordElapsedMs / 1000)}
              </span>
            </>
          ) : (
            <>
              <RecDotIcon className="rec-idle-dot" />
              <span>Record</span>
            </>
          )}
        </button>
      </div>

      {recordError ? <div className="rec-error">{recordError}</div> : null}
    </div>
  );
}
