"use client";

import Link from "next/link";
import type { PracticeStatus } from "@/lib/types";
import StatusControl from "@/components/home/StatusControl";
import FocusNote from "@/components/clip/FocusNote";
import { BackIcon, EyeIcon, EyeOffIcon, TranscriptIcon, WideIcon } from "./Icons";

interface Props {
  title: string;
  folderName: string | null;
  showVideo: boolean;
  canHideVideo: boolean;
  onToggleVideo: () => void;
  showFocus: boolean;
  onToggleFocus: () => void;
  /** Wide mode: large video, transcript as a side panel. */
  wide: boolean;
  canWide: boolean;
  onToggleWide: () => void;
  showTranscript: boolean;
  onToggleTranscript: () => void;
  status: PracticeStatus;
  onSetStatus: (next: PracticeStatus) => void;
}

export default function ClipHeader({
  title,
  folderName,
  showVideo,
  canHideVideo,
  onToggleVideo,
  showFocus,
  onToggleFocus,
  wide,
  canWide,
  onToggleWide,
  showTranscript,
  onToggleTranscript,
  status,
  onSetStatus,
}: Props) {
  return (
    <header className="clip-head">
      <div className="clip-head-inner">
        <Link href="/" className="back-btn" aria-label="Back to library">
          <BackIcon />
        </Link>
        <div className="clip-meta-col">
          {folderName && <div className="clip-crumb">{folderName}</div>}
          <div className="clip-title-row">
            <span className="clip-title">{title}</span>
            <StatusControl status={status} onSet={onSetStatus} variant="static" />
            <FocusNote />
          </div>
        </div>
        <div className="clip-actions">
          {wide && (
            <button
              type="button"
              className={"icon-btn wide-only" + (showTranscript ? " active" : "")}
              onClick={onToggleTranscript}
              aria-pressed={showTranscript}
            >
              <TranscriptIcon />
              <span>Transcript</span>
            </button>
          )}
          {canWide && (
            <button
              type="button"
              className={"icon-btn wide-only" + (wide ? " active" : "")}
              onClick={onToggleWide}
              aria-pressed={wide}
              title="Wide mode (W)"
              aria-keyshortcuts="W"
            >
              <WideIcon />
              <span>Wide</span>
            </button>
          )}
          {canHideVideo && (
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleVideo}
            >
              {showVideo ? <EyeOffIcon /> : <EyeIcon />}
              <span>{showVideo ? "Hide video" : "Show video"}</span>
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleFocus}
          >
            {showFocus ? <EyeOffIcon /> : <EyeIcon />}
            <span>{showFocus ? "Hide subtitle" : "Show subtitle"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
