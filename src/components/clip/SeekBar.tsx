"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatClock } from "./video-controls";
import "./seekbar.css";

interface Props {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  /** Called on every touch, so the controls around the bar stay visible. */
  onInteract?: () => void;
  /** The bar sits in a view the app turned by 90 degrees. */
  rotated?: boolean;
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

/** A seek bar that can be dragged with a finger or the mouse. */
export default function SeekBar({ currentTime, duration, onSeek, onInteract, rotated = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragTime, setDragTime] = useState<number | null>(null);

  const timeAt = (e: PointerEvent<HTMLDivElement>): number => {
    const el = ref.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    const ratio = rotated
      ? (e.clientY - r.top) / r.height
      : (e.clientX - r.left) / r.width;
    return clamp01(ratio) * duration;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (duration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const t = timeAt(e);
    setDragTime(t);
    onSeek(t);
    onInteract?.();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragTime === null) return;
    const t = timeAt(e);
    setDragTime(t);
    onSeek(t);
    onInteract?.();
  };
  const endDrag = () => setDragTime(null);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    e.stopPropagation();
    const next = currentTime + (e.key === "ArrowLeft" ? -3 : 3);
    onSeek(Math.min(duration, Math.max(0, next)));
    onInteract?.();
  };

  const shown = dragTime ?? currentTime;
  const pct = duration > 0 ? clamp01(shown / duration) * 100 : 0;

  return (
    <div
      ref={ref}
      className={"seekbar" + (dragTime !== null ? " is-dragging" : "")}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(shown)}
      aria-valuetext={formatClock(shown)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      <div className="seekbar-track">
        <div className="seekbar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="seekbar-knob" style={{ left: `${pct}%` }} />
    </div>
  );
}
