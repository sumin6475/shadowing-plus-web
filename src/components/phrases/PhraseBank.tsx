"use client";

import Link from "next/link";
import type {
  PhraseDisplayStatus,
  PhraseLearningStatus,
  PhraseQuickCheck,
} from "@/lib/phrase-srs";
import {
  ChevronDownIcon,
  NoteIcon,
  PencilIcon,
  TrashIcon,
  PlusIcon,
} from "./Icons";

// Phrase Bank page pieces, wired to real phrase_items data. The learning
// status (New → Recognizing → Practicing → Ready, plus a derived "Needs
// refresh") is only ever set by a learner quick check.

export interface PhraseRow {
  id: string;
  text: string;
  kind: string;
  meaning: string | null;
  usage_note: string | null;
  start_time: number | null;
  video_id: string | null;
  status: "pending" | "ready" | "failed";
  // Fields from migration 018 — optional so the page renders before it's applied.
  learning_status?: PhraseLearningStatus;
  ease_factor?: number | null;
  interval_days?: number | null;
  lapses?: number | null;
  due_at?: string | null;
  last_practiced_at?: string | null;
  island?: string | null;
  tags?: string[] | null;
  source_context?: {
    source?: string;
    sentence?: string;
    translation?: string | null;
  } | null;
  created_at: string;
  video: { title: string; video_url: string | null } | null;
}

type StatusMeta = { label: string; blurb: string };

export const PB_STATUS: Record<PhraseDisplayStatus, StatusMeta> = {
  new: { label: "New", blurb: "Saved, not checked yet." },
  recognizing: { label: "Recognizing", blurb: "You understand it when you see it." },
  practicing: { label: "Practicing", blurb: "You can use it with a hint." },
  ready: { label: "Ready to use", blurb: "You can use it without a hint." },
  refresh: { label: "Needs refresh", blurb: "The review date has passed." },
};

// Filter order. `refresh` is derived from the review date, not stored.
export const PB_ORDER: PhraseDisplayStatus[] = ["new", "recognizing", "practicing", "ready", "refresh"];

export const PB_CHECKS: { id: PhraseQuickCheck; label: string; note: string }[] = [
  { id: "recognized", label: "I only recognized it", note: "You knew the meaning but could not use it" },
  { id: "withhelp", label: "I used it with help", note: "You used it with a hint or an example" },
  { id: "onmyown", label: "I used it on my own", note: "You used it without a hint" },
];

function formatRelative(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return null;
  const day = Math.round((Date.now() - t) / 86_400_000);
  if (day <= 0) return "today";
  if (day === 1) return "yesterday";
  if (day < 30) return `${day} days ago`;
  const mo = Math.round(day / 30);
  return mo < 12 ? `${mo}mo ago` : `${Math.round(day / 365)}y ago`;
}


export function PhraseCard({
  p,
  displayStatus,
  open,
  checked,
  onToggle,
  onCheck,
  onEditNote,
  onDelete,
}: {
  p: PhraseRow;
  displayStatus: PhraseDisplayStatus;
  open: boolean;
  checked: { id: PhraseQuickCheck; days: number } | null;
  onToggle: () => void;
  onCheck: (c: PhraseQuickCheck) => void;
  onEditNote: () => void;
  onDelete: () => void;
}) {
  const manual = p.source_context?.source === "manual" || (!p.video_id && !p.video);
  const context = p.source_context?.sentence ?? null;
  const sourceHref =
    !manual && p.video_id
      ? `/player/${p.video_id}${p.start_time != null ? `?t=${Math.floor(p.start_time)}` : ""}`
      : null;
  const practiced = formatRelative(p.last_practiced_at);
  const tags = p.tags ?? [];
  const status = PB_STATUS[displayStatus];

  return (
    <article className={"pb-card" + (open ? " open" : "")}>
      <div
        className="pb-card-main"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h3 className="pb-phrase">{p.text}</h3>
          {p.status === "ready" ? (
            p.meaning && <p className="pb-gloss">{p.meaning}</p>
          ) : (
            <p className="pb-gloss pb-muted">
              {p.status === "failed" ? "No explanation available." : "Writing the explanation…"}
            </p>
          )}
          {context && <p className="pb-context">{context}</p>}
          {p.usage_note && (
            <p className="pb-note">
              <NoteIcon />
              {p.usage_note}
            </p>
          )}
          {sourceHref && p.video && (
            <p className="pb-source">
              From{" "}
              <Link href={sourceHref} onClick={(e) => e.stopPropagation()}>
                {p.video.title}
              </Link>
            </p>
          )}
          {(p.island || tags.length > 0) && (
            <div className="pb-tags">
              {p.island && <span className="pb-tag">{p.island}</span>}
              {tags.map((t) => (
                <span key={t} className="pb-tag">{t}</span>
              ))}
            </div>
          )}
        </div>
        <div className="pb-side">
          {/* "New" is the default, so it gets no label. */}
          {displayStatus !== "new" && (
            <span
              className={"pb-status" + (displayStatus === "refresh" ? " is-due" : "")}
              title={status.blurb}
            >
              {status.label}
            </span>
          )}
          {practiced && <span className="pb-dates">Practiced {practiced}</span>}
          <span className="pb-chevron" aria-hidden="true">
            <ChevronDownIcon />
          </span>
        </div>
      </div>

      {open && (
        <div className="pb-card-foot">
          <span className="label">How did it go?</span>
          {PB_CHECKS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={"pb-check" + (checked?.id === c.id ? " picked" : "")}
              title={c.note}
              onClick={() => onCheck(c.id)}
            >
              {c.label}
            </button>
          ))}
          {checked && (
            <span className="pb-echo">
              Next review in {checked.days} day{checked.days === 1 ? "" : "s"}
            </span>
          )}
          <div className="pb-foot-spacer">
            <button type="button" className="pb-icon-btn" title="Edit note" aria-label="Edit note" onClick={onEditNote}>
              <PencilIcon />
            </button>
            <button type="button" className="pb-icon-btn" title="Delete phrase" aria-label="Delete phrase" onClick={onDelete}>
              <TrashIcon />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export function PhraseBankEmpty({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="empty-state">
      <div className="empty-title">No phrases yet</div>
      <p>
        In the player, select words in the transcript and save them as a
        phrase. You can also add a phrase here.
      </p>
      <button type="button" className="btn primary" onClick={onAdd}>
        <PlusIcon /> Add phrase
      </button>
    </div>
  );
}

export function NoResults({ q, onClear, onAdd }: { q: string; onClear: () => void; onAdd: () => void }) {
  return (
    <div className="empty-state">
      <div className="empty-title">
        {q ? `No phrase matches “${q}”` : "No phrases with this status"}
      </div>
      <div className="pb-empty-actions">
        <button type="button" className="btn" onClick={onClear}>
          Show all phrases
        </button>
        {q && (
          <button type="button" className="btn" onClick={onAdd}>
            <PlusIcon /> Add “{q}”
          </button>
        )}
      </div>
    </div>
  );
}
