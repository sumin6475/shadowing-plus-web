"use client";

import { useState } from "react";
import type { Job, StageName } from "@/lib/types";
import { jobStageLabel } from "@/lib/job-stage-label";

interface Props {
  job: Job;
  onChanged: () => void;
}

export default function JobCard({ job, onChanged }: Props) {
  const [busy, setBusy] = useState<string | null>(null);

  const isFailed = job.status === "failed";
  const isReady = job.status === "ready";
  const isRunning = !isFailed && !isReady && job.status !== "pending";

  const stageLabel = jobStageLabel(job);

  async function retry(stage: StageName) {
    setBusy(stage);
    try {
      await fetch(`/api/jobs/${job.id}/retry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      onChanged();
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!confirm(`Remove "${job.title}"? The uploaded file is deleted too.`)) {
      return;
    }
    setBusy("delete");
    try {
      await fetch(`/api/jobs/${job.id}`, { method: "DELETE" });
      onChanged();
    } finally {
      setBusy(null);
    }
  }

  const fillCls =
    "job-progress-fill" + (isReady ? " is-ready" : isRunning ? " is-running" : "");

  return (
    <div className="job-card">
      <div className="job-card-head">
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="job-title">{job.title}</div>
          <div className={"job-stage" + (isFailed ? " is-failed" : "")}>
            {stageLabel}
          </div>
        </div>
        {isFailed && job.current_stage && (
          <button
            type="button"
            className="btn"
            onClick={() => retry(job.current_stage!)}
            disabled={busy !== null}
          >
            {busy === job.current_stage ? "Trying again…" : "Try again"}
          </button>
        )}
        <button
          type="button"
          className="job-remove"
          onClick={remove}
          disabled={busy !== null}
        >
          {busy === "delete" ? "Removing…" : "Remove"}
        </button>
      </div>

      {isFailed ? (
        job.error && <div className="job-error">{job.error}</div>
      ) : (
        <div className="job-progress">
          <div className={fillCls} style={{ width: `${job.progress}%` }} />
        </div>
      )}
    </div>
  );
}
