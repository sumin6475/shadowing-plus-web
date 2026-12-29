"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import MobilePractice, {
  type PracticeQueueItem,
} from "@/components/mobile/MobilePractice";
import DesktopPractice from "@/components/practice/DesktopPractice";
import MobileTabBar from "@/components/mobile/MobileTabBar";

import "../home.css";
import "../mobile.css";
import "./practice.css";

interface PracticeRow {
  id: string;
  memo: string | null;
  ease_factor: number | null;
  interval_days: number | null;
  due_at: string | null;
  lapses: number | null;
  segment: {
    id: string;
    text: string;
    translation: string | null;
    start_time: number;
    end_time: number;
    video: {
      id: string;
      title: string;
      audio_url: string;
      folder: { id: string; name: string; color: string | null } | null;
    };
  } | null;
}

export default function PracticePage() {
  return (
    <Suspense fallback={null}>
      <PracticeInner />
    </Suspense>
  );
}

function PracticeInner() {
  const params = useSearchParams();
  const mode = params.get("mode"); // 'all' or null
  const clipId = params.get("clip"); // optional filter
  const [queue, setQueue] = useState<PracticeQueueItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      let q = supabase
        .from("bookmarks")
        .select(
          "id, memo, ease_factor, interval_days, due_at, lapses, segment:segments(id, text, translation, start_time, end_time, video:videos!inner(id, title, audio_url, folder:folders(id, name, color)))",
        )
        .order("due_at", { ascending: true, nullsFirst: true });

      if (mode !== "all") {
        q = q.lte("due_at", new Date().toISOString());
      }

      const { data, error } = await q;
      if (error) {
        console.error("practice queue load failed:", error.message);
        setErr(error.message);
        setQueue([]);
        return;
      }
      const rows = (data ?? []) as unknown as PracticeRow[];
      const filtered = clipId
        ? rows.filter((r) => r.segment?.video.id === clipId)
        : rows;

      const built: PracticeQueueItem[] = filtered.flatMap((r) => {
        if (!r.segment?.video) return [];
        const v = r.segment.video;
        return [
          {
            bookmarkId: r.id,
            segmentId: r.segment.id,
            videoId: v.id,
            videoTitle: v.title,
            audioUrl: v.audio_url,
            folder: v.folder
              ? { id: v.folder.id, color: v.folder.color }
              : null,
            folderName: v.folder?.name ?? null,
            startTime: r.segment.start_time,
            endTime: r.segment.end_time,
            text: r.segment.text,
            translation: r.segment.translation,
            note: r.memo,
            srs: {
              ease_factor: r.ease_factor ?? 2.5,
              interval_days: r.interval_days ?? 0,
              lapses: r.lapses ?? 0,
            },
          },
        ];
      });
      setQueue(built);
    }
    load();
  }, [mode, clipId]);

  if (queue === null) {
    return (
      <StateMessage>
        <p>Loading…</p>
      </StateMessage>
    );
  }

  if (err) {
    return (
      <StateMessage title="Could not load your practice list">
        <p>Check your connection, then reload the page.</p>
      </StateMessage>
    );
  }

  if (queue.length === 0) {
    return (
      <StateMessage title={mode === "all" ? "No bookmarks yet" : "Nothing to review now"}>
        <p>
          {mode === "all"
            ? "Bookmark a line in the player to practice it here."
            : "Your bookmarked sentences come back here when they are due for review."}
        </p>
        {mode !== "all" && (
          <Link href="/practice?mode=all" className="pr-done-btn primary">
            Practice all bookmarks
          </Link>
        )}
      </StateMessage>
    );
  }

  return (
    <>
      <MobilePractice initialQueue={queue} />
      <DesktopPractice initialQueue={queue} />
    </>
  );
}

/** Loading, error and empty states. The same content on mobile and desktop. */
function StateMessage({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const body = (
    <>
      {title && <h1 className="pr-done-title">{title}</h1>}
      <div className="pr-done-sub">{children}</div>
    </>
  );
  return (
    <>
      <div className="m-app">
        <div className="m-bar">
          <div className="m-bar-spacer">
            <div className="m-bar-title">Practice</div>
          </div>
        </div>
        <div className="m-content pr-state">{body}</div>
        <MobileTabBar active="practice" />
      </div>
      <div className="pr-page">
        <div className="pr-bar">
          <div className="pr-bar-inner">
            <div className="pr-bar-left">
              <Link
                href="/bookmarks"
                className="pr-back"
                aria-label="Back to bookmarks"
                title="Back to bookmarks"
              >
                ←
              </Link>
              <h1 className="pr-title">Practice</h1>
            </div>
          </div>
        </div>
        <div className="pr-done pr-state">{body}</div>
      </div>
    </>
  );
}
