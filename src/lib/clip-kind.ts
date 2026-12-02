import type { Video } from "./types";

export type ClipKind = "audio" | "video";

/** Library label for a clip. */
export function clipKind(video: Pick<Video, "media_type">): ClipKind {
  return video.media_type;
}
