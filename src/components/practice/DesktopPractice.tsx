"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { SrsVerdict } from "@/lib/types";
import { applyVerdict, type SrsState } from "@/lib/srs";
import { VERDICTS, intervalLabel } from "@/lib/practice-verdicts";
import { resolveAudioUrl } from "@/lib/resolve-media";
import type { PracticeQueueItem } from "@/components/mobile/MobilePractice";
import { PauseIcon, PlayIcon } from "@/components/clip/Icons";

const SPEEDS = [0.5, 0.7, 0.85, 1.0, 1.15, 1.25, 1.5];

interface UndoEntry {
  item: PracticeQueueItem;
  prevSrs: SrsState;
  cursorWas: number;
  wasAgain: boolean;
}

function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function prettySpeed(s: number): string {
  return s.toFixed(2).replace(/\.?0+$/, "") + "×";
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}
function LoopIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 5.5h7a3 3 0 010 6H5.5" />
      <path d="M5 3.5L3 5.5l2 2" />
      <path d="M11 13.5l2-2-2-2" />
    </svg>
  );
}

export default function DesktopPractice({
  initialQueue,
}: {
  initialQueue: PracticeQueueItem[];
}) {
  const router = useRouter();
  const [queue, setQueue] = useState<PracticeQueueItem[]>(initialQueue);
  const [cursor, setCursor] = useState(0);
  const [showKo, setShowKo] = useState(true);
  const [loop, setLoop] = useState(true);
  const [speedI, setSpeedI] = useState(2); // 0.85
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);

  const audioRef = useRef<HTMLAudioElement>(null);

  const total = queue.length;
  const item = queue[cursor];
  const isDone = !item;
  const speed = SPEEDS[speedI];

  // Wire audio src + seek. Seek must wait for loadedmetadata; setting
  // currentTime before metadata is ignored by some browsers (iOS Safari).
  // The item's audioUrl is a bare R2 key, so resolve it to a signed URL first.
  useEffect(() => {
    if (!item || !audioRef.current) return;
    const a = audioRef.current;
    let cancelled = false;
    const seek = () => {
      a.currentTime = item.startTime;
      setCurrentTime(item.startTime);
    };
    a.playbackRate = speed;
    resolveAudioUrl(item.videoId).then((url) => {
      if (cancelled || !url) return;
      if (a.src !== url) {
        a.src = url;
        a.addEventListener("loadedmetadata", seek, { once: true });
        a.load();
      } else if (a.readyState >= 1) {
        seek();
      } else {
        a.addEventListener("loadedmetadata", seek, { once: true });
      }
    });
    return () => {
      cancelled = true;
      a.removeEventListener("loadedmetadata", seek);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.bookmarkId]);

  useEffect(() => {
    const a = audioRef.current;
    if (a) a.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => {
      setCurrentTime(a.currentTime);
      if (item && a.currentTime >= item.endTime) {
        if (loop) a.currentTime = item.startTime;
        else a.pause();
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
    };
  }, [item, loop]);

  const togglePlay = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  }, []);

  const advance = useCallback(
    async (verdict: SrsVerdict) => {
      if (!item) return;
      const prevSrs = item.srs;
      const cursorWas = cursor;
      const next = applyVerdict(prevSrs, verdict);
      const newSrs: SrsState = {
        ease_factor: next.ease_factor,
        interval_days: next.interval_days,
        lapses: next.lapses,
      };

      setQueue((prev) => {
        const copy = prev.slice();
        if (verdict === "again") {
          const moved = { ...copy[cursorWas], srs: newSrs };
          copy.splice(cursorWas, 1);
          copy.push(moved);
        } else {
          copy[cursorWas] = { ...copy[cursorWas], srs: newSrs };
        }
        return copy;
      });
      if (verdict !== "again") setCursor((c) => c + 1);
      setUndoStack((u) => [...u.slice(-2), { item, prevSrs, cursorWas, wasAgain: verdict === "again" }]);

      try {
        await fetch(`/api/bookmarks/${item.bookmarkId}/verdict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verdict }),
        });
      } catch {
        /* swallow */
      }
    },
    [cursor, item],
  );

  const undo = useCallback(async () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setUndoStack((u) => u.slice(0, -1));
    setQueue((prev) => {
      const copy = prev.slice();
      const idx = copy.findIndex((q) => q.bookmarkId === last.item.bookmarkId);
      if (idx >= 0) copy.splice(idx, 1);
      copy.splice(last.cursorWas, 0, { ...last.item, srs: last.prevSrs });
      return copy;
    });
    setCursor(last.cursorWas);
    try {
      await fetch(`/api/bookmarks/${last.item.bookmarkId}/verdict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restore: last.prevSrs }),
      });
    } catch {
      /* swallow */
    }
  }, [undoStack]);

  const restart = useCallback(() => {
    setQueue(initialQueue);
    setCursor(0);
    setUndoStack([]);
  }, [initialQueue]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isDone) {
        if (e.key === "Escape") router.push("/bookmarks");
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "1") advance("again");
      else if (e.key === "2") advance("good");
      else if (e.key === "3") advance("easy");
      else if (e.key === "k" || e.key === "K" || e.key === "t" || e.key === "T") {
        setShowKo((v) => !v);
      } else if (e.key === "l" || e.key === "L") setLoop((v) => !v);
      else if (e.key === ",") setSpeedI((i) => (i + 1) % SPEEDS.length);
      else if (e.key === "Escape") router.push("/bookmarks");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance, isDone, router, togglePlay]);

  const bar = (
    <div className="pr-bar-left">
      <button
        type="button"
        className="pr-back"
        onClick={() => router.push("/bookmarks")}
        aria-label="Back to bookmarks"
        title="Back to bookmarks (Esc)"
      >
        <CloseIcon />
      </button>
      <h1 className="pr-title">Practice</h1>
    </div>
  );

  if (isDone) {
    return (
      <div className="pr-page">
        <div className="pr-bar">
          <div className="pr-bar-inner">{bar}</div>
        </div>

        <div className="pr-done">
          <h2 className="pr-done-title">Practice finished</h2>
          <p className="pr-done-sub">
            You reviewed {total} sentence{total === 1 ? "" : "s"}.
          </p>
          <div className="pr-done-actions">
            <button type="button" className="pr-done-btn" onClick={restart}>
              Practice again
            </button>
            <Link href="/bookmarks" className="pr-done-btn primary">
              Back to bookmarks
            </Link>
          </div>
        </div>
        <audio ref={audioRef} preload="auto" style={{ display: "none" }} />
      </div>
    );
  }

  const playerDuration = item.endTime - item.startTime;
  const playerPos = Math.max(0, currentTime - item.startTime);
  const playerPct = playerDuration > 0 ? Math.min(100, (playerPos / playerDuration) * 100) : 0;

  return (
    <div className="pr-page">
      <div className="pr-bar">
        <div className="pr-bar-inner">
          {bar}
          <div className="pr-bar-right">
            <button
              type="button"
              className="pr-undo-btn"
              onClick={undo}
              disabled={undoStack.length === 0}
            >
              Undo
            </button>
            <span className="pr-count">
              {cursor + 1} of {total}
            </span>
          </div>
        </div>
      </div>

      <div className="pr-stage">
        <div className="pr-stage-col">
          <div className="pr-sentence">
            <p className="pr-en">{item.text}</p>
            {item.translation && showKo && (
              <p className="pr-ko">{item.translation}</p>
            )}
            {item.note && <p className="pr-note">{item.note}</p>}
          </div>

          {/* Compact player */}
          <div className="pr-player">
            <button
              type="button"
              className="pr-player-play"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              title={(playing ? "Pause" : "Play") + " (Space)"}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <span className="pr-player-time">{formatTime(playerPos)}</span>
            <div
              className="pr-player-progress"
              role="slider"
              aria-valuemin={0}
              aria-valuemax={playerDuration}
              aria-valuenow={playerPos}
              onClick={(e) => {
                const a = audioRef.current;
                if (!a) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / rect.width;
                a.currentTime = item.startTime + Math.max(0, Math.min(1, ratio)) * playerDuration;
              }}
            >
              <div className="pr-player-progress-fill" style={{ width: `${playerPct}%` }} />
            </div>
            <span className="pr-player-time" style={{ textAlign: "right" }}>
              {formatTime(playerDuration)}
            </span>
            <button
              type="button"
              className="pr-player-speed"
              onClick={() => setSpeedI((i) => (i + 1) % SPEEDS.length)}
              aria-label={`Playback speed ${prettySpeed(speed)}. Click to change.`}
              title="Change the playback speed"
            >
              {prettySpeed(speed)}
            </button>
          </div>

          <div className="pr-tools">
            <button
              type="button"
              className={"pr-tool" + (loop ? " is-on" : "")}
              onClick={() => setLoop((v) => !v)}
              aria-pressed={loop}
              title="Repeat the sentence until you pause (L)"
            >
              <LoopIcon /> Loop
            </button>
            {item.translation && (
              <button
                type="button"
                className={"pr-tool" + (showKo ? " is-on" : "")}
                onClick={() => setShowKo((v) => !v)}
                aria-pressed={showKo}
                title={(showKo ? "Hide the translation" : "Show the translation") + " (T)"}
              >
                Translation
              </button>
            )}
          </div>

          <Link href={`/player/${item.videoId}?t=${item.startTime}`} className="pr-src">
            From {item.videoTitle}
          </Link>
        </div>

        <div className="pr-srs-wrap">
          <div className="pr-srs-label">How did it go?</div>
          <div className="pr-srs">
            {VERDICTS.map((v, i) => (
              <button
                key={v.id}
                type="button"
                className={"pr-srs-btn " + v.id}
                onClick={() => advance(v.id)}
                title={`${v.hint} (${i + 1})`}
              >
                <span className="pr-srs-btn-label">{v.label}</span>
                <span className="pr-srs-btn-sub">{intervalLabel(v.id, item.srs)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <audio ref={audioRef} preload="auto" style={{ display: "none" }} />
    </div>
  );
}
