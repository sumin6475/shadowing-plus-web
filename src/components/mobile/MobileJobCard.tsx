"use client";

import { useState } from "react";
import type { Job } from "@/lib/types";
import { jobStageLabel } from "@/lib/job-stage-label";
import { CheckIcon } from "@/components/home/Icons";

function XIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

interface Props {
  job: Job;
  onChanged: () => void;
}

export default function MobileJobCard({ job, onChanged }: Props) {
  const [busy, setBusy] = useState(false);

  const isFailed = job.status === "failed";
  const isReady = job.status === "ready";

  const pct = isReady ? 100 : Math.max(0, Math.min(100, Math.round(job.progress)));

  const statusText = jobStageLabel(job);

  async function dismiss() {
    if (!confirm(`Remove "${job.title}"? The uploaded file is deleted too.`)) return;
    setBusy(true);
    try {
      await fetch(`/api/jobs/${job.id}`, { method: "DELETE" });
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function retry() {
    if (!job.current_stage) return;
    setBusy(true);
    try {
      await fetch(`/api/jobs/${job.id}/retry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: job.current_stage }),
      });
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  const cardCls =
    "m-upload" +
    (isReady ? " is-done" : "") +
    (isFailed ? " is-failed" : "");

  return (
    <div className={cardCls}>
      <div className="m-upload-head">
        <span className="m-upload-thumb">
          {isReady ? (
            <CheckIcon width="18" height="18" />
          ) : isFailed ? (
            <XIcon />
          ) : (
            <span className="m-upload-spin" aria-hidden="true" />
          )}
        </span>
        <div className="m-upload-info">
          <div className="m-upload-name">{job.title}</div>
          <div className="m-upload-status">
            <span
              className={
                "m-upload-status-text" + (isReady ? " is-done" : "")
              }
            >
              {statusText}
            </span>
            <span className="m-upload-pct">{isReady || isFailed ? "" : pct + "%"}</span>
          </div>
        </div>
        {isFailed ? (
          <button
            type="button"
            className="m-upload-cancel"
            onClick={retry}
            disabled={busy}
          >
            {busy ? "Trying again…" : "Try again"}
          </button>
        ) : (
          <button
            type="button"
            className="m-upload-cancel"
            onClick={dismiss}
            disabled={busy}
            aria-label="Remove"
          >
            <XIcon />
          </button>
        )}
      </div>

      <div className="m-upload-track">
        <div className="m-upload-fill" style={{ width: pct + "%" }} />
      </div>

    </div>
  );
}
