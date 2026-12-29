"use client";

import Link from "next/link";
import type { MediaType } from "@/lib/types";
import { ClipThumb } from "@/components/home/Icons";
import BookmarkItem, { type BookmarkItemData } from "./BookmarkItem";

interface PlayState {
  /** Which bookmark, if any, is currently playing inside this group. */
  playingBookmarkId: string | null;
}

interface Props {
  videoId: string;
  videoTitle: string;
  mediaType: MediaType;
  folderName: string | null;
  items: BookmarkItemData[];
  play: PlayState;
  /** Deep-link target to highlight + scroll to, if it lives in this group. */
  highlightedBookmarkId?: string | null;
  onPlayBookmark: (bm: BookmarkItemData) => void;
  onRemoveBookmark: (bookmarkId: string) => void;
}

export default function BookmarkGroup({
  videoId,
  videoTitle,
  mediaType,
  folderName,
  items,
  play,
  highlightedBookmarkId,
  onPlayBookmark,
  onRemoveBookmark,
}: Props) {
  return (
    <section className="bm-group">
      <Link href={`/player/${videoId}`} className="bm-group-head">
        <ClipThumb kind={mediaType} />
        <span className="bm-group-body">
          <span className="bm-group-title">{videoTitle}</span>
          {folderName && <span className="bm-group-meta">{folderName}</span>}
        </span>
      </Link>
      <div className="bm-list">
        {items.map((bm) => (
          <BookmarkItem
            key={bm.bookmarkId}
            bm={bm}
            playing={play.playingBookmarkId === bm.bookmarkId}
            highlighted={highlightedBookmarkId === bm.bookmarkId}
            onPlay={() => onPlayBookmark(bm)}
            onRemove={() => onRemoveBookmark(bm.bookmarkId)}
          />
        ))}
      </div>
    </section>
  );
}
