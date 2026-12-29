"use client";

import { useMediaQuery } from "./use-media-query";

const QUERY = "(max-width: 768px)";

// Returns false on the server and during the first client render to match
// desktop, then flips to the real value after mount. CSS handles the visual
// layout switch via @media — this hook is only used to gate effects (keyboard
// listeners, observers, realtime subscriptions) to the active shell so we
// don't double up work in both shells.
export function useIsMobile(): boolean {
  return useMediaQuery(QUERY);
}
