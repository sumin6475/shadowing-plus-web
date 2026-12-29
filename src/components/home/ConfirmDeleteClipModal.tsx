"use client";

import { useEffect } from "react";
import type { Video } from "@/lib/types";

interface Props {
  open: boolean;
  video: Video | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmDeleteClipModal({
  open,
  video,
  onCancel,
  onConfirm,
}: Props) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel, onConfirm]);

  if (!open || !video) return null;

  return (
    <div
      className="nf-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        className="nf-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dcl-title"
        aria-describedby="dcl-body"
      >
        <header className="nf-head">
          <h2 id="dcl-title" className="nf-title">
            Delete “{video.title}”?
          </h2>
        </header>

        <p id="dcl-body" className="nf-body nf-text">
          This also deletes its transcript, bookmarks, notes and practice
          progress.
        </p>

        <footer className="nf-foot">
          <div className="nf-foot-actions">
            <button type="button" className="btn ghost" onClick={onCancel} autoFocus>
              Cancel
            </button>
            <button type="button" className="btn danger" onClick={onConfirm}>
              Delete clip
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
