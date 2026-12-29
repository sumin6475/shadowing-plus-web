// Stroke icon set for the clip page. Ported from the design handoff
// (shadowing-plus/project/icons.jsx). 1.6px stroke, currentColor.

import type { SVGProps } from "react";

const stroke: SVGProps<SVGSVGElement> = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export function BackIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M9.5 3.5L5 8l4.5 4.5" />
    </svg>
  );
}

export function BookmarkIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M4 3v11l4-2.5 4 2.5V3z" />
    </svg>
  );
}

export function EyeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M2 8s2.2-3.5 6-3.5S14 8 14 8s-2.2 3.5-6 3.5S2 8 2 8z" />
      <circle cx="8" cy="8" r="1.6" />
    </svg>
  );
}

export function EyeOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M2.5 8s2-4 5.5-4c1.2 0 2.2.5 3 1.2M13.5 8s-2 4-5.5 4c-1.2 0-2.2-.5-3-1.2" />
      <path d="M6.5 6.5a2 2 0 003 2.6" />
      <path d="M2.5 2.5L13.5 13.5" />
    </svg>
  );
}

export function PlayIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" {...props}>
      <path d="M5 3.5v9l7-4.5z" />
    </svg>
  );
}

export function PauseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" {...props}>
      <rect x="4" y="3" width="3" height="10" rx="0.5" />
      <rect x="9" y="3" width="3" height="10" rx="0.5" />
    </svg>
  );
}

export function PrevIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M10 4L6 8l4 4" />
    </svg>
  );
}

export function NextIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M6 4l4 4-4 4" />
    </svg>
  );
}

export function ReplayIcon(props: SVGProps<SVGSVGElement>) {
  // Clean clockwise refresh arrow (↻). The previous path drew a broken
  // half-arc with a detached arrowhead; this is a proper ~3/4 circle with
  // the head meeting the top of the ring.
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M14 8a6 6 0 1 1-1.76-4.24" />
      <path d="M14 2v3.3h-3.3" />
    </svg>
  );
}

export function SearchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L13 13" />
    </svg>
  );
}

export function DotsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" {...props}>
      <circle cx="4" cy="8" r="1.2" />
      <circle cx="8" cy="8" r="1.2" />
      <circle cx="12" cy="8" r="1.2" />
    </svg>
  );
}

export function RecDotIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" {...props}>
      <circle cx="8" cy="8" r="5" />
    </svg>
  );
}

export function StopRecIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" {...props}>
      <rect x="4.5" y="4.5" width="7" height="7" rx="1.2" />
    </svg>
  );
}

export function FullscreenIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M2.5 6V2.5H6M13.5 6V2.5H10M2.5 10v3.5H6M13.5 10v3.5H10" />
    </svg>
  );
}

export function ExitFullscreenIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M6 2.5V6H2.5M10 2.5V6h3.5M6 13.5V10H2.5M10 13.5V10h3.5" />
    </svg>
  );
}

/** Zoom the video so it fills the screen. */
export function FillIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <rect x="1.5" y="4" width="13" height="8" rx="1.5" />
      <path d="M5.5 6.5L4 8l1.5 1.5M10.5 6.5L12 8l-1.5 1.5" />
    </svg>
  );
}

export function WideIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <rect x="1.5" y="4" width="13" height="8" rx="1.2" />
    </svg>
  );
}

export function ChevronDownIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

export function TranscriptIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M2.5 4h11M2.5 8h11M2.5 12h7" />
    </svg>
  );
}

export function LinePrevIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M4 3.5v9" />
      <path d="M12.5 4v8L6 8z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LineNextIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" {...stroke} {...props}>
      <path d="M12 3.5v9" />
      <path d="M3.5 4v8L10 8z" fill="currentColor" stroke="none" />
    </svg>
  );
}
