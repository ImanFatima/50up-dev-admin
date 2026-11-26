"use client";

import { useEffect, useState } from "react";
import {
  getFlaggedSummary,
  type FlaggedSummary,
} from "@/lib/activity/activity-service";

/** Re-checked this often while the portal is open, and whenever the tab regains focus. */
const REFRESH_MS = 60_000;

/**
 * The latest flag counts for the admin notice and sidebar badge. A failed check keeps the last
 * known counts: the notice is a convenience, and the Flagged Members page stays the full record.
 *
 * Pass `enabled` only once the admin session is restored: calling earlier races the session's own
 * token refresh, and the backend treats two parallel refreshes as token reuse and signs her out.
 */
export function useFlaggedSummary(enabled: boolean): FlaggedSummary | null {
  const [summary, setSummary] = useState<FlaggedSummary | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    async function load() {
      try {
        const next = await getFlaggedSummary();
        if (!cancelled) setSummary(next);
      } catch {
        // Keep the last known counts.
      }
    }
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    window.addEventListener("focus", load);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [enabled]);

  return summary;
}
