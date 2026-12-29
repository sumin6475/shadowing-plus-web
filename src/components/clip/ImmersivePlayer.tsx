"use client";

import { useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import type { Segment } from "@/lib/types";
import WordText from "@/components/WordText";
import { visibleTranslation } from "@/lib/pipeline/translate-map";
import { formatExportTime } from "@/lib/transcript-export";
import SeekBar from "./SeekBar";
import {
  BackIcon,
  ChevronDownIcon,
  FillIcon,
  LineNextIcon,
  LinePrevIcon,
  PauseIcon,
  PlayIcon,
  RecDotIcon,
  ReplayIcon,
  StopRecIcon,
} from "./Icons";
import {
  formatClock,
  formatSpeed,
  useAutoHideControls,
  useStageTap,
} from "./video-controls";
import "./immersive.css";

/**
 * How the full-screen view sits on the screen.
 * - landscape: the screen is wider than tall (phone on its side, desktop).
 * - rotated: the screen is upright but the clip is wide, so the app turns the
 *   view by 90 degrees. This works when the phone's rotation is locked.
 * - upright: the screen and the clip are both tall.
 */
export type ImmersiveMode = "landscape" | "rotated" | "upright";

interface Props {
  active: boolean;
  mode: ImmersiveMode;
  /** "back" leaves the clip (phone held on its side); "exit" closes full screen. */
  exitKind: "back" | "exit";
  onExit: () => void;
  title: string;
  /** Empty container the page moves the one <video> element into. */
  videoSlotRef: RefObject<HTMLDivElement | null>;
  segment: Segment | null;
  showTranslation: boolean;
  playing: boolean;
  currentTime: number;
  duration: number;
  speed: number;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onSeek: (time: number) => void;
  onNextSpeed: () => void;
  onToggleTranslation: () => void;
  isRecording: boolean;
  recordElapsedMs: number;
  recordBusy: boolean;
  onToggleRecord: () => void;
}

export default function ImmersivePlayer({
  active,
  mode,
  exitKind,
  onExit,
  title,
  videoSlotRef,
  segment,
  showTranslation,
  playing,
  currentTime,
  duration,
  speed,
  onTogglePlay,
  onPrev,
  onNext,
  onReplay,
  onSeek,
  onNextSpeed,
  onToggleTranslation,
  isRecording,
  recordElapsedMs,
  recordBusy,
  onToggleRecord,
}: Props) {
  // Zoom the video until it covers the screen (it then also runs under the
  // camera cutout). Off by default so nothing is cropped.
  const [fill, setFill] = useState(false);
  const controls = useAutoHideControls(playing);
  const rotated = mode === "rotated";
  const tap = useStageTap({ onToggle: controls.toggle, onPrev, onNext, rotated });

  // A moving mouse keeps the controls on screen. Touch uses taps instead.
  const lastMove = useRef(0);
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    if (controls.visible && e.timeStamp - lastMove.current < 500) return;
    lastMove.current = e.timeStamp;
    controls.poke();
  };

  const stop = (e: MouseEvent) => e.stopPropagation();
  const act = (fn: () => void) => () => {
    fn();
    controls.poke();
  };

  const ko = visibleTranslation(segment?.translation);

  const prevBtn = (
    <button type="button" className="imm-btn lg" onClick={act(onPrev)} aria-label="Previous line">
      <LinePrevIcon />
    </button>
  );
  const playBtn = (
    <button
      type="button"
      className="imm-play"
      onClick={act(onTogglePlay)}
      aria-label={playing ? "Pause" : "Play"}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </button>
  );
  const nextBtn = (
    <button type="button" className="imm-btn lg" onClick={act(onNext)} aria-label="Next line">
      <LineNextIcon />
    </button>
  );
  const replayBtn = (
    <button type="button" className="imm-pill" onClick={act(onReplay)}>
      <ReplayIcon />
      {mode === "upright" ? "Replay" : "Replay line"}
    </button>
  );
  const recordBtn = (
    <button
      type="button"
      className={"imm-pill" + (isRecording ? " is-recording" : "")}
      onClick={act(onToggleRecord)}
      disabled={recordBusy}
      aria-pressed={isRecording}
    >
      {isRecording ? <StopRecIcon /> : <RecDotIcon className="imm-rec-dot" />}
      {isRecording ? `Stop ${formatExportTime(recordElapsedMs / 1000)}` : "Record"}
    </button>
  );
  const seek = (
    <>
      <span className="imm-time">{formatClock(currentTime)}</span>
      <SeekBar
        currentTime={currentTime}
        duration={duration}
        onSeek={onSeek}
        onInteract={controls.poke}
        rotated={rotated}
      />
      <span className="imm-time">{formatClock(duration)}</span>
    </>
  );

  return (
    <div
      className={
        "imm imm-" + mode +
        (fill ? " is-fill" : "") +
        (controls.visible ? " controls-on" : "")
      }
      hidden={!active}
      role="dialog"
      aria-modal="true"
      aria-label="Full screen player"
    >
      <div className="imm-stage" onClick={active ? tap : undefined} onPointerMove={onPointerMove}>
        <div ref={videoSlotRef} className="imm-video-slot" />
        {active && (
          <>
            <div className="imm-dim" />

            <div className="imm-top" onClick={stop}>
              <button
                type="button"
                className="imm-btn"
                onClick={onExit}
                aria-label={exitKind === "back" ? "Back to library" : "Exit full screen"}
              >
                {exitKind === "back" ? <BackIcon /> : <ChevronDownIcon />}
              </button>
              <div className="imm-title">{title}</div>
              <button
                type="button"
                className={"imm-pill" + (showTranslation ? " is-on" : "")}
                onClick={act(onToggleTranslation)}
                aria-pressed={showTranslation}
              >
                Translation
              </button>
              <button
                type="button"
                className="imm-pill"
                onClick={act(onNextSpeed)}
                aria-label={`Playback speed ${formatSpeed(speed)}. Tap to change.`}
              >
                {formatSpeed(speed)}
              </button>
              <button
                type="button"
                className={"imm-btn" + (fill ? " is-on" : "")}
                onClick={act(() => setFill((v) => !v))}
                aria-pressed={fill}
                aria-label="Fill the screen"
                title="Fill the screen"
              >
                <FillIcon />
              </button>
            </div>

            {mode !== "upright" && (
              <div className="imm-center" onClick={stop}>
                {prevBtn}
                {playBtn}
                {nextBtn}
              </div>
            )}

            <div className="imm-bottom">
              {segment && (
                <div className="imm-sub" onClick={stop}>
                  <p className="imm-sub-en">
                    <WordText
                      text={segment.text}
                      segmentStart={segment.start_time}
                      segmentEnd={segment.end_time}
                      words={segment.words}
                      currentTime={currentTime}
                      onWordClick={onSeek}
                      playedClassName="imm-word-played"
                      unplayedClassName="imm-word-unplayed"
                    />
                  </p>
                  {showTranslation && ko && <p className="imm-sub-ko">{ko}</p>}
                </div>
              )}
              {mode === "upright" ? (
                <>
                  <div className="imm-row" onClick={stop}>{seek}</div>
                  <div className="imm-ctl" onClick={stop}>
                    {replayBtn}
                    {prevBtn}
                    {playBtn}
                    {nextBtn}
                    {recordBtn}
                  </div>
                </>
              ) : (
                <div className="imm-row" onClick={stop}>
                  {replayBtn}
                  {seek}
                  {recordBtn}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
