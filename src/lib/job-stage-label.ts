import type { Job, StageName } from "@/lib/types";

// What the user sees while a clip is being prepared. The stage names
// themselves stay out of the UI.
const STAGE_LABELS: Record<StageName, string> = {
  extract: "Reading the audio",
  transcribe: "Transcribing",
  postprocess: "Cleaning up the transcript",
  translate: "Translating",
  persist: "Saving",
};

/** One short status line for an upload, shared by the desktop and mobile cards. */
export function jobStageLabel(job: Job): string {
  if (job.status === "failed") return "Could not finish";
  if (job.status === "ready") return "Ready";
  return job.current_stage ? STAGE_LABELS[job.current_stage] : "Waiting to start";
}
