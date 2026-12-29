"use client";

import Link from "next/link";
import type { Video } from "@/lib/types";
import type { BookmarkItemData } from "@/components/bookmarks/BookmarkItem";
import MobileTabBar from "./MobileTabBar";
import { NoteIcon, PauseIcon, PlayIcon, PracticeIcon, TrashIcon } from "./Icons";

export interface MobileBookmarkGroup {
  videoId: string;
  videoTitle: string;
  mediaType: Video["media_type"];
  folderName: string | null;
  items: BookmarkItemData[];
}

interface Props {
  groups: MobileBookmarkGroup[];
  visible: MobileBookmarkGroup[];
  filters: { id: string; label: string; count: number }[];
  filterVideoId: string;
  setFilter: (id: string) => void;
  loading: boolean;
  playingBookmarkId: string | null;
  /** Deep-link target to highlight + scroll to (from the Review bot). */
  highlightedBookmarkId?: string | null;
  onPlay: (bm: BookmarkItemData) => void;
  onRemove: (bookmarkId: string) => void;
  onEditNote: (bookmarkId: string, current: string | null) => void;
}

function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function MobileBookmarks({
  groups,
  visible,
  filters,
  filterVideoId,
  setFilter,
  loading,
  playingBookmarkId,
  highlightedBookmarkId,
  onPlay,
  onRemove,
  onEditNote,
}: Props) {
  return (
    <div className="m-app">
      {/* TOP BAR */}
      <div className="m-bar">
        <div className="m-bar-spacer">
          <h1 className="m-bar-title">Bookmarks</h1>
        </div>
      </div>

      {/* CONTENT */}
      <div className="m-content">
        {loading ? (
          <div className="m-empty">Loading…</div>
        ) : groups.length === 0 ? (
          <div className="m-empty">
            No bookmarks yet. In a clip, tap the bookmark icon on a line to
            save it here.
          </div>
        ) : (
          <>
            {groups.length > 1 && (
            <div className="m-chips" role="tablist">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={"m-chip" + (filterVideoId === f.id ? " active" : "")}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                  <span className="m-chip-count">{f.count}</span>
                </button>
              ))}
            </div>
            )}

            {visible.map((g) => (
              <div className="m-bm-group" key={g.videoId}>
                <div className="m-bm-group-head">
                  <Link
                    href={`/player/${g.videoId}`}
                    style={{ minWidth: 0, flex: 1, color: "inherit", textDecoration: "none" }}
                  >
                    <div className="m-bm-group-title">{g.videoTitle}</div>
                    {g.folderName && (
                      <div className="m-bm-group-meta">{g.folderName}</div>
                    )}
                  </Link>
                  <Link
                    href={`/practice?clip=${g.videoId}`}
                    className="m-icon-btn"
                    style={{ color: "var(--accent-text)" }}
                    aria-label="Practice this clip"
                  >
                    <PracticeIcon />
                  </Link>
                </div>

                {g.items.map((bm) => {
                  const isPlaying = playingBookmarkId === bm.bookmarkId;
                  const isHighlighted =
                    highlightedBookmarkId === bm.bookmarkId;
                  return (
                    <div
                      key={bm.bookmarkId}
                      id={`m-bm-${bm.bookmarkId}`}
                      className={
                        "m-bm-card" + (isHighlighted ? " highlighted" : "")
                      }
                    >
                      <div className="m-bm-card-time">{formatTime(bm.startTime)}</div>
                      <p className="m-bm-card-en">{bm.text}</p>
                      {bm.translation && (
                        <p className="m-bm-card-ko">{bm.translation}</p>
                      )}
                      {bm.note && (
                        <p className="m-bm-card-note">{bm.note}</p>
                      )}
                      <div className="m-bm-card-foot">
                        <div className="m-bm-card-actions">
                          <button
                            type="button"
                            className="m-bm-action"
                            aria-label="Edit note"
                            onClick={() => onEditNote(bm.bookmarkId, bm.note)}
                          >
                            <NoteIcon />
                          </button>
                          <button
                            type="button"
                            className="m-bm-action"
                            aria-label="Remove bookmark"
                            onClick={() => onRemove(bm.bookmarkId)}
                          >
                            <TrashIcon />
                          </button>
                          <button
                            type="button"
                            className="m-bm-action primary"
                            aria-label={isPlaying ? "Pause" : "Play"}
                            onClick={() => onPlay(bm)}
                          >
                            {isPlaying ? <PauseIcon /> : <PlayIcon />}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </>
        )}
      </div>

      {groups.length > 0 && (
        <Link href="/practice" className="m-fab">
          <PracticeIcon /> Practice all
        </Link>
      )}

      <MobileTabBar active="bookmarks" />
    </div>
  );
}
