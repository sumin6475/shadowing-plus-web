"use client";

import type { RefObject, MouseEvent } from "react";
import type { MediaType } from "@/lib/types";
import { FullscreenIcon, PauseIcon, PlayIcon, WideIcon } from "./Icons";

interface Props {
  mediaType: MediaType;
  videoSrc: string | null;
  /** Empty positioned container the page projects the hoisted <video> into. */
  videoSlotRef: RefObject<HTMLDivElement | null>;
  playing: boolean;
  currentTime: number;
  duration: number;
  abA: number | null;
  abB: number | null;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  wide: boolean;
  onToggleWide: () => void;
  onFullscreen: () => void;
}

function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

export default function ClipPlayer({
  mediaType,
  videoSrc,
  videoSlotRef,
  playing,
  currentTime,
  duration,
  abA,
  abB,
  onTogglePlay,
  onSeek,
  wide,
  onToggleWide,
  onFullscreen,
}: Props) {
  const showVideoEl = mediaType === "video" && !!videoSrc;
  const progressPct = duration > 0 ? clamp01(currentTime / duration) * 100 : 0;
  const aPct = abA !== null && duration > 0 ? clamp01(abA / duration) * 100 : null;
  const bPct = abB !== null && duration > 0 ? clamp01(abB / duration) * 100 : null;

  const handleProgressClick = (e: MouseEvent<HTMLDivElement>) => {
    if (duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = clamp01((e.clientX - rect.left) / rect.width);
    onSeek(ratio * duration);
  };

  return (
    <div className={"player" + (showVideoEl ? "" : " audio-only")}>
      {showVideoEl ? (
        <div
          ref={videoSlotRef}
          className="player-video-slot"
          onClick={onTogglePlay}
          onDoubleClick={onFullscreen}
        />
      ) : null}
      <div className="player-bar">
        <button
          type="button"
          className="play-fab"
          onClick={onTogglePlay}
          aria-label={playing ? "Pause" : "Play"}
          title={(playing ? "Pause" : "Play") + " (Space)"}
          aria-keyshortcuts="Space"
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <span>{formatTime(currentTime)}</span>
        <div
          className="progress"
          onClick={handleProgressClick}
          title="Left and Right arrow keys skip 3 seconds"
        >
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          <div className="progress-knob" style={{ left: `${progressPct}%` }} />
          {aPct !== null && (
            <div className="ab-marker" style={{ left: `${aPct}%` }} />
          )}
          {bPct !== null && (
            <div className="ab-marker" style={{ left: `${bPct}%` }} />
          )}
        </div>
        <span>{formatTime(duration)}</span>
        {showVideoEl && (
          <>
            <button
              type="button"
              className={"player-bar-btn wide-only" + (wide ? " is-on" : "")}
              onClick={onToggleWide}
              aria-pressed={wide}
              aria-label="Wide mode"
              title="Wide mode (W)"
              aria-keyshortcuts="W"
            >
              <WideIcon />
            </button>
            <button
              type="button"
              className="player-bar-btn"
              onClick={onFullscreen}
              aria-label="Full screen"
              title="Full screen (F)"
              aria-keyshortcuts="F"
            >
              <FullscreenIcon />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
