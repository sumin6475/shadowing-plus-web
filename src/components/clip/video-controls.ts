"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";

const HIDE_AFTER_MS = 3000;
const DOUBLE_TAP_MS = 300;

/**
 * On-video controls that hide while the clip plays.
 * They stay on screen while paused, and for a few seconds after each touch.
 */
export function useAutoHideControls(playing: boolean) {
  const [awake, setAwake] = useState(true);
  // Bumped on every touch so the hide timer starts again.
  const [touch, setTouch] = useState(0);

  useEffect(() => {
    if (!playing || !awake) return;
    const id = window.setTimeout(() => setAwake(false), HIDE_AFTER_MS);
    return () => window.clearTimeout(id);
  }, [playing, awake, touch]);

  const visible = !playing || awake;
  const poke = () => {
    setAwake(true);
    setTouch((n) => n + 1);
  };
  const toggle = () => {
    if (playing && awake) setAwake(false);
    else poke();
  };
  return { visible, poke, toggle };
}

/**
 * Tap handling for the video surface: one tap shows or hides the controls,
 * a double tap on the left or right side goes to the previous or next line.
 * `rotated` is for the full-screen view that the app turns by 90 degrees.
 */
export function useStageTap(opts: {
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  rotated?: boolean;
}) {
  const last = useRef<{ t: number; side: number } | null>(null);

  return (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const pos = opts.rotated
      ? (e.clientY - r.top) / r.height
      : (e.clientX - r.left) / r.width;
    const side = pos < 0.35 ? -1 : pos > 0.65 ? 1 : 0;
    const prev = last.current;
    if (prev && side !== 0 && prev.side === side && e.timeStamp - prev.t < DOUBLE_TAP_MS) {
      last.current = null;
      opts.onToggle(); // undo what the first tap did
      if (side < 0) opts.onPrev();
      else opts.onNext();
      return;
    }
    last.current = { t: e.timeStamp, side };
    opts.onToggle();
  };
}

export function formatClock(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export function formatSpeed(s: number): string {
  return s.toFixed(2).replace(/\.?0+$/, "") + "×";
}
