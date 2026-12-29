"use client";

import Link from "next/link";
import type { Folder, Video } from "@/lib/types";
import { folderColor } from "@/lib/folder-color";
import {
  dailyMinutes,
  currentStreak,
  type PracticeSession,
} from "@/lib/practice-stats";
import { formatDuration } from "@/lib/format-duration";
import { ClipThumb, PlusIcon } from "./Icons";

// Home: the clips in focus, this week's practice minutes, and folder progress.

function ChevronRight() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 4l4 4-4 4" />
    </svg>
  );
}

function FolderCard({
  folder,
  count,
  done,
  onOpen,
}: {
  folder: Folder;
  count: number;
  done: number;
  onOpen: () => void;
}) {
  const pct = count ? Math.round((done / count) * 100) : 0;
  return (
    <button type="button" className="folder-card" onClick={onOpen}>
      <span className="folder-card-top">
        <span className="folder-card-dot" style={{ color: folderColor(folder) }} />
        <span className="folder-card-name">{folder.name}</span>
      </span>
      <span className="folder-bar" style={{ color: folderColor(folder) }}>
        <span className="fb-fill" style={{ width: pct + "%" }} />
      </span>
      <span className="folder-card-foot">
        {count === 0 ? "No clips" : `${done} of ${count} completed`}
      </span>
    </button>
  );
}

export interface DashboardProps {
  videos: Video[];
  folders: Folder[];
  practiceSessions: PracticeSession[];
  loading: boolean;
  onAddClip: () => void;
  onOpenLibrary: () => void;
  onSelectFolder: (id: string) => void;
  onNewFolder: () => void;
}

export default function Dashboard({
  videos,
  folders,
  practiceSessions,
  loading,
  onAddClip,
  onOpenLibrary,
  onSelectFolder,
  onNewFolder,
}: DashboardProps) {
  const week = dailyMinutes(practiceSessions, 7);
  const weekTotal = week.reduce((a, d) => a + d.minutes, 0);
  const maxMin = Math.max(...week.map((d) => d.minutes), 1);
  const streak = currentStreak(practiceSessions);
  const status = (v: Video) => v.practice_status ?? "none";
  const focusing = videos.filter((v) => status(v) === "focusing").slice(0, 6);

  const folderVideoCount = new Map<string, number>();
  const folderDoneCount = new Map<string, number>();
  for (const v of videos) {
    if (!v.folder_id) continue;
    folderVideoCount.set(v.folder_id, (folderVideoCount.get(v.folder_id) ?? 0) + 1);
    if (status(v) === "done") {
      folderDoneCount.set(v.folder_id, (folderDoneCount.get(v.folder_id) ?? 0) + 1);
    }
  }

  return (
    <main className="main">
      <div className="main-inner">
        <header className="page-head">
          <h1 className="page-title">Home</h1>
          <div className="page-actions">
            <button type="button" className="btn primary" onClick={onAddClip}>
              <PlusIcon /> Add clip
            </button>
          </div>
        </header>

        {loading ? (
          <p className="empty">Loading…</p>
        ) : videos.length === 0 ? (
          <div className="empty-state">
            <div className="empty-title">Add your first clip</div>
            <p>
              Upload a video or audio file. You get a timed transcript with a
              translation, and you can loop it one line at a time.
            </p>
            <button type="button" className="btn primary" onClick={onAddClip}>
              <PlusIcon /> Add clip
            </button>
          </div>
        ) : (
          <>
            <section>
              <div className="dash-section-head">
                <h2 className="dash-section-title">Continue practicing</h2>
                <button type="button" className="dash-section-link" onClick={onOpenLibrary}>
                  All clips <ChevronRight />
                </button>
              </div>
              {focusing.length > 0 ? (
                <ul className="list">
                  {focusing.map((clip) => {
                    const folder = clip.folder_id
                      ? folders.find((f) => f.id === clip.folder_id)
                      : null;
                    return (
                      <li key={clip.id}>
                        <Link className="item" href={`/player/${clip.id}`}>
                          <ClipThumb kind={clip.media_type} />
                          <div className="item-body">
                            <span className="item-title">
                              <span className="item-title-text">{clip.title}</span>
                            </span>
                            {folder && (
                              <div className="item-folder-sub">
                                <span
                                  className="item-folder-dot"
                                  style={{ color: folderColor(folder) }}
                                  aria-hidden="true"
                                />
                                <span className="item-folder-sub-name">{folder.name}</span>
                              </div>
                            )}
                          </div>
                          <div className="item-duration">
                            {formatDuration(clip.duration)}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="empty">
                  Set a clip&rsquo;s status to Focusing and it shows up here.
                </p>
              )}
            </section>

            <section>
              <div className="dash-section-head">
                <h2 className="dash-section-title">Practice this week</h2>
                {weekTotal > 0 && (
                  <div className="dash-section-figures">
                    <span>{weekTotal} min</span>
                    {streak > 1 && <span>{streak}-day streak</span>}
                  </div>
                )}
              </div>
              {weekTotal > 0 ? (
                <div className="chart">
                  {week.map((d) => (
                    <div
                      key={d.key}
                      className={"chart-col" + (d.isToday ? " is-today" : "")}
                    >
                      <div className="chart-barwrap">
                        {d.minutes > 0 && (
                          <span className="chart-value">{d.minutes}</span>
                        )}
                        <div
                          className="chart-bar"
                          style={{
                            height:
                              d.minutes > 0
                                ? `${Math.max(Math.round((d.minutes / maxMin) * 100), 4)}%`
                                : 0,
                          }}
                        />
                      </div>
                      <span className="chart-day">{d.label}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="empty">
                  Minutes you spend shadowing a clip are counted here.
                </p>
              )}
            </section>

            <section>
              <div className="dash-section-head">
                <h2 className="dash-section-title">Folders</h2>
                <button type="button" className="dash-section-link" onClick={onNewFolder}>
                  <PlusIcon width={12} height={12} /> New folder
                </button>
              </div>
              {folders.length > 0 ? (
                <div className="folder-grid">
                  {folders.map((f) => (
                    <FolderCard
                      key={f.id}
                      folder={f}
                      count={folderVideoCount.get(f.id) ?? 0}
                      done={folderDoneCount.get(f.id) ?? 0}
                      onOpen={() => onSelectFolder(f.id)}
                    />
                  ))}
                </div>
              ) : (
                <p className="empty">Folders group clips from the same show or topic.</p>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
