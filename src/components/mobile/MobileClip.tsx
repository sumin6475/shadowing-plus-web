"use client";

import { useEffect, useMemo, useRef, useState, type RefObject, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import type { LoopMode, Segment, Video } from "@/lib/types";
import WordText from "@/components/WordText";
import {
  BackIcon,
  BookmarkFilledIcon,
  BookmarkIcon,
  EyeIcon,
  EyeOffIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  ShadowIcon,
  SearchIcon,
  Skip3BackIcon,
  Skip3ForwardIcon,
} from "./Icons";
import { FullscreenIcon, RecDotIcon, StopRecIcon } from "@/components/clip/Icons";
import SeekBar from "@/components/clip/SeekBar";
import { useAutoHideControls, useStageTap } from "@/components/clip/video-controls";
import RecordingsPanel from "@/components/clip/RecordingsPanel";
import TranscriptMenu from "@/components/clip/TranscriptMenu";
import { useLineTap } from "@/components/clip/text-selection";
import { formatExportTime } from "@/lib/transcript-export";
import { isTranscriptLineVisible } from "@/lib/transcript-filter";
import { visibleTranslation } from "@/lib/pipeline/translate-map";
import type { PracticeRecording } from "@/lib/usePracticeRecordings";

interface Props {
  video: Video;
  segments: Segment[];
  currentIndex: number;
  showTranslation: boolean;
  playing: boolean;
  currentTime: number;
  abActive: boolean;
  loopMode: LoopMode;
  speed: number;
  /** Switch to the next playback speed; wraps back to the slowest. */
  onNextSpeed: () => void;
  videoSlotRef: RefObject<HTMLDivElement | null>;
  /** Width / height of the video picture; null until it is known. */
  videoAspect: number | null;
  onFullscreen: () => void;
  bookmarkedIds: Set<string>;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onToggleAB: () => void;
  onToggleLoop: () => void;
  onToggleTranslation: () => void;
  onSeek: (t: number) => void;
  onSeekBy: (delta: number) => void;
  onSelectSegment: (i: number) => void;
  onToggleSegmentBookmark: (segmentId: string) => void;
  isRecording: boolean;
  recordElapsedMs: number;
  recordBusy: boolean;
  onToggleRecord: () => void;
  recordError: string | null;
  recordings: PracticeRecording[];
  recordingPlayingId: string | null;
  recordingsSaving: boolean;
  recordingsError: string | null;
  onPlayRecording: (item: PracticeRecording) => void;
  onDeleteRecording: (id: string) => void;
  targetLang: string;
  englishOnly: boolean;
  onEnglishOnlyChange: (next: boolean) => void;
  onRetranslate?: () => void;
  retranslating?: boolean;
}

function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function formatSpeed(s: number): string {
  return s.toFixed(2).replace(/\.?0+$/, "") + "×";
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

// Mobile-only preference: hide the focus subtitle card below the player.
const FOCUS_HIDDEN_KEY = "sp:m:focus-hidden";

export default function MobileClip({
  video,
  segments,
  currentIndex,
  showTranslation,
  playing,
  currentTime,
  abActive,
  loopMode,
  speed,
  onNextSpeed,
  videoSlotRef,
  videoAspect,
  onFullscreen,
  bookmarkedIds,
  onTogglePlay,
  onPrev,
  onNext,
  onReplay,
  onToggleAB,
  onToggleLoop,
  onToggleTranslation,
  onSeek,
  onSeekBy,
  onSelectSegment,
  onToggleSegmentBookmark,
  isRecording,
  recordElapsedMs,
  recordBusy,
  onToggleRecord,
  recordError,
  recordings,
  recordingPlayingId,
  recordingsSaving,
  recordingsError,
  onPlayRecording,
  onDeleteRecording,
  targetLang,
  englishOnly,
  onEnglishOnlyChange,
  onRetranslate,
  retranslating,
}: Props) {
  const router = useRouter();
  const transcriptRef = useRef<HTMLDivElement>(null);
  const lineTap = useLineTap(onSelectSegment);
  const isVideo = video.media_type === "video" && !!video.video_url;
  const segment = segments[currentIndex] ?? null;
  const focusKo = visibleTranslation(segment?.translation);
  // On-video controls: shown on tap, hidden again while the clip plays.
  const controls = useAutoHideControls(playing);
  const stageTap = useStageTap({ onToggle: controls.toggle, onPrev, onNext });

  // Focus card visibility. Seed lazily from localStorage (SSR-safe: window is
  // undefined on the server, so it defaults to visible and hydrates from the
  // stored choice on the client). Persisted so the choice sticks across clips.
  const [showFocus, setShowFocus] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return localStorage.getItem(FOCUS_HIDDEN_KEY) !== "1";
    } catch {
      return true;
    }
  });
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [bookmarksOnly, setBookmarksOnly] = useState(false);
  const toggleFocus = () =>
    setShowFocus((v) => {
      const next = !v;
      try {
        localStorage.setItem(FOCUS_HIDDEN_KEY, next ? "0" : "1");
      } catch {
        /* ignore */
      }
      return next;
    });
  const duration = video.duration ?? 0;
  const progressPct = duration > 0 ? clamp01(currentTime / duration) * 100 : 0;

  // Karaoke scroll: the current line stays pinned at ~1/3 down the transcript
  // viewport while the lines slide underneath it. We track the list's visible
  // height so we can pad the top/bottom enough that even the first and last
  // lines can reach the anchor.
  const [listHeight, setListHeight] = useState(0);
  useEffect(() => {
    const listEl = transcriptRef.current;
    if (!listEl) return;
    const ro = new ResizeObserver(() => {
      // Read clientHeight (the scroll viewport, padding included) rather than
      // contentRect.height — the latter excludes our own karaoke padding, which
      // would feed back into the padding calc and oscillate. clientHeight is
      // fixed by the flex layout, so it's stable. Async callback, fires once
      // on observe to seed the initial value.
      setListHeight(listEl.clientHeight);
    });
    ro.observe(listEl);
    return () => ro.disconnect();
  }, []);

  const visibleLines = useMemo(
    () =>
      segments
        .map((seg, index) => ({ seg, index }))
        .filter(({ seg }) =>
          isTranscriptLineVisible(seg, { query, bookmarksOnly, bookmarkedIds }),
        ),
    [segments, query, bookmarksOnly, bookmarkedIds],
  );

  const ANCHOR = 0.34; // current line sits ~1/3 from the top
  const padTop = Math.round(listHeight * ANCHOR);
  const padBottom = Math.round(listHeight * (1 - ANCHOR));

  useEffect(() => {
    const listEl = transcriptRef.current;
    const lineEl = listEl?.querySelector<HTMLElement>(".m-line.is-current");
    if (!listEl || !lineEl) return;

    const listRect = listEl.getBoundingClientRect();
    const lineRect = lineEl.getBoundingClientRect();
    const target =
      listEl.scrollTop + (lineRect.top - listRect.top) - listRect.height * ANCHOR;
    listEl.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
  }, [currentIndex, listHeight]);

  const handleProgressClick = (e: MouseEvent<HTMLDivElement>) => {
    if (duration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = clamp01((e.clientX - rect.left) / rect.width);
    onSeek(ratio * duration);
  };

  return (
    <div className={"m-app" + (isVideo ? " has-video" : "")}>
      {isVideo ? (
        /* VIDEO — edge to edge, black up to the top of the screen. Tap it to
           show Back, full screen and the seek bar. */
        <div className="m-stage">
          <div
            className={"m-player" + (controls.visible ? " controls-on" : "")}
            style={{ aspectRatio: videoAspect ?? 16 / 9 }}
            onClick={stageTap}
          >
            <div ref={videoSlotRef} className="m-player-video-slot" />
            <div className="m-player-dim" />
            <div className="m-player-top" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="m-vbtn"
                aria-label="Back"
                onClick={() => router.push("/")}
              >
                <BackIcon />
              </button>
              <div className="m-player-title">{video.title}</div>
              <button
                type="button"
                className="m-vbtn"
                aria-label="Full screen"
                onClick={onFullscreen}
              >
                <FullscreenIcon />
              </button>
            </div>
            <button
              type="button"
              className="m-player-play"
              aria-label={playing ? "Pause" : "Play"}
              onClick={(e) => {
                e.stopPropagation();
                onTogglePlay();
                controls.poke();
              }}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <div className="m-player-seek" onClick={(e) => e.stopPropagation()}>
              <span>{formatTime(currentTime)}</span>
              <SeekBar
                currentTime={currentTime}
                duration={duration}
                onSeek={onSeek}
                onInteract={controls.poke}
              />
              <span>{formatTime(duration)}</span>
            </div>
            <div className="m-player-line" aria-hidden>
              <div style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="m-bar clip-bar">
          <button
            type="button"
            className="m-icon-btn bordered"
            aria-label="Back"
            onClick={() => router.push("/")}
          >
            <BackIcon />
          </button>
          <div className="m-bar-clip-title">{video.title}</div>
        </div>
      )}

      {/* CONTENT — clip-mode keeps player+focus pinned, only transcript scrolls */}
      <div className="m-content m-content-clip">
        {/* Audio clips have no picture, so the player is only the transport bar. */}
        {!isVideo && (
          <div className="m-player audio-only">
            <div className="m-player-bar">
              <button
                type="button"
                className="m-play-fab"
                onClick={onTogglePlay}
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <span>{formatTime(currentTime)}</span>
              <div
                className="m-progress"
                onClick={handleProgressClick}
                role="slider"
                aria-label="Seek"
                aria-valuemin={0}
                aria-valuemax={duration}
                aria-valuenow={currentTime}
              >
                <div className="m-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
        )}

        {/* Focus card */}
        {showFocus && segment && (
          <div className="m-focus">
            <p className="m-focus-en">
              <WordText
                text={segment.text}
                segmentStart={segment.start_time}
                segmentEnd={segment.end_time}
                words={segment.words}
                currentTime={currentTime}
                onWordClick={onSeek}
                playedClassName="m-word-played"
                unplayedClassName="m-word-unplayed"
              />
            </p>
            {showTranslation && focusKo && (
              <p className="m-focus-ko">{focusKo}</p>
            )}
          </div>
        )}

        {/* Transcript */}
        <div className="m-transcript">
          <div className="m-transcript-head">
            <div className="m-transcript-title">Transcript</div>
            <div className="m-transcript-actions">
              <button
                type="button"
                className={"m-icon-btn" + (bookmarksOnly ? " is-on" : "")}
                title={bookmarksOnly ? "Show all lines" : "Show bookmarked lines"}
                aria-label={bookmarksOnly ? "Show all lines" : "Filter to bookmarked lines"}
                aria-pressed={bookmarksOnly}
                onClick={() => setBookmarksOnly((v) => !v)}
              >
                <BookmarkIcon />
              </button>
              <button
                type="button"
                className={"m-icon-btn" + (searchOpen || query.trim() ? " is-on" : "")}
                title="Search transcript"
                aria-label="Search transcript"
                aria-pressed={searchOpen || !!query.trim()}
                onClick={() => setSearchOpen((v) => !v)}
              >
                <SearchIcon />
              </button>
              <TranscriptMenu
                title={video.title}
                targetLang={targetLang}
                segments={segments}
                englishOnly={englishOnly}
                onEnglishOnlyChange={onEnglishOnlyChange}
                variant="mobile"
                onRetranslate={onRetranslate}
                retranslating={retranslating}
              />
            </div>
          </div>
          {searchOpen && (
            <div className="m-transcript-search">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the transcript"
                aria-label="Search transcript"
              />
            </div>
          )}
          <RecordingsPanel
            items={recordings}
            playingId={recordingPlayingId}
            saving={recordingsSaving}
            error={recordingsError}
            onPlay={onPlayRecording}
            onDelete={onDeleteRecording}
            variant="mobile"
          />
          <div
            ref={transcriptRef}
            className="m-transcript-list"
            style={{ paddingTop: padTop, paddingBottom: padBottom }}
          >
            {visibleLines.length === 0 ? (
              <p className="m-transcript-empty">
                {bookmarksOnly && !query.trim()
                  ? "No bookmarked lines in this clip."
                  : "No lines match this filter."}
              </p>
            ) : visibleLines.map(({ seg, index: i }) => {
              const isBookmarked = bookmarkedIds.has(seg.id);
              const ko = visibleTranslation(seg.translation);
              return (
                <div
                  key={seg.id}
                  className={"m-line" + (i === currentIndex ? " is-current" : "")}
                  onPointerDown={lineTap.onPointerDown}
                  onPointerMove={lineTap.onPointerMove}
                  onClick={(e) => lineTap.onClick(e, i)}
                >
                  <div className="m-line-time">{formatTime(seg.start_time)}</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="m-line-en" data-seg-id={seg.id}>{seg.text}</div>
                    {showTranslation && ko && (
                      <div className="m-line-ko">{ko}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    className={"m-line-bookmark" + (isBookmarked ? " is-on" : "")}
                    aria-label="Bookmark line"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSegmentBookmark(seg.id);
                    }}
                  >
                    {isBookmarked ? <BookmarkFilledIcon /> : <BookmarkIcon />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* DOCK */}
      <div className="m-dock">
        <div className="m-dock-tools">
          <button type="button" className="m-tool-chip" onClick={onReplay}>
            <ShadowIcon /> Replay line
          </button>
          <button
            type="button"
            className={"m-tool-chip" + (isRecording ? " is-recording" : "")}
            onClick={onToggleRecord}
            disabled={recordBusy}
            aria-pressed={isRecording}
          >
            {isRecording ? <StopRecIcon /> : <RecDotIcon className="rec-idle-dot" />}
            {isRecording ? `Stop ${formatExportTime(recordElapsedMs / 1000)}` : "Record"}
          </button>
          <button
            type="button"
            className={"m-tool-chip" + (showTranslation ? " is-on" : "")}
            onClick={onToggleTranslation}
            aria-pressed={showTranslation}
          >
            Translation
          </button>
          <button
            type="button"
            className={"m-tool-chip" + (showFocus ? " is-on" : "")}
            onClick={toggleFocus}
            aria-pressed={showFocus}
          >
            {showFocus ? <EyeIcon /> : <EyeOffIcon />}
            Subtitle
          </button>
          <button
            type="button"
            className={"m-tool-chip" + (abActive ? " is-on" : "")}
            onClick={onToggleAB}
            aria-pressed={abActive}
          >
            A–B repeat
          </button>
          <button
            type="button"
            className={"m-tool-chip" + (loopMode !== "off" ? " is-on" : "")}
            onClick={onToggleLoop}
            aria-pressed={loopMode !== "off"}
          >
            {loopMode === "sentence" ? "Loop line" : loopMode === "off" ? "Loop" : "Loop clip"}
          </button>
          <button
            type="button"
            className="m-tool-chip"
            onClick={onNextSpeed}
            aria-label={`Playback speed ${formatSpeed(speed)}. Tap to change.`}
          >
            Speed {formatSpeed(speed)}
          </button>
        </div>
        {recordError ? <div className="m-rec-error">{recordError}</div> : null}
        <div className="m-dock-main">
          <button type="button" className="m-dock-btn" onClick={onPrev} aria-label="Previous line">
            <PrevIcon />
          </button>
          <button type="button" className="m-dock-btn" onClick={() => onSeekBy(-3)} aria-label="Skip back 3s">
            <Skip3BackIcon />
          </button>
          <button type="button" className="m-dock-play" onClick={onTogglePlay}>
            {playing ? <PauseIcon /> : <PlayIcon />}
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" className="m-dock-btn" onClick={() => onSeekBy(3)} aria-label="Skip forward 3s">
            <Skip3ForwardIcon />
          </button>
          <button type="button" className="m-dock-btn" onClick={onNext} aria-label="Next line">
            <NextIcon />
          </button>
        </div>
      </div>
    </div>
  );
}
