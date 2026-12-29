import type { SrsVerdict } from "@/lib/types";
import { applyVerdict, type SrsState } from "@/lib/srs";

/** The three answers on the practice screen, in display order (keys 1, 2, 3). */
export const VERDICTS: { id: SrsVerdict; label: string; hint: string }[] = [
  { id: "again", label: "Again", hint: "Show this sentence again in this session" },
  { id: "good", label: "Good", hint: "Review it again after the time shown" },
  { id: "easy", label: "Easy", hint: "Wait longer before the next review" },
];

/** When the sentence comes back if the user picks this verdict. */
export function intervalLabel(verdict: SrsVerdict, state: SrsState): string {
  if (verdict === "again") return "This session";
  const days = applyVerdict(state, verdict, new Date()).interval_days;
  if (days < 1) return "Tomorrow";
  if (days < 30) {
    const n = Math.round(days);
    return n === 1 ? "In 1 day" : `In ${n} days`;
  }
  const months = Math.round(days / 30);
  return months === 1 ? "In 1 month" : `In ${months} months`;
}
