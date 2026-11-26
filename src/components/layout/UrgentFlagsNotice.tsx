"use client";

import { useEffect, useSyncExternalStore } from "react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import type { FlaggedSummary } from "@/lib/activity/activity-service";

/** Per browser: the newest urgent flag this admin has already seen or closed. */
const ACK_KEY = "fettle.admin.urgentFlagsSeenUpTo";
const FLAGGED_PAGE = "/flagged-members";

function readAck(): number {
  try {
    return Number(window.localStorage.getItem(ACK_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function markSeen(value: number): void {
  try {
    window.localStorage.setItem(ACK_KEY, String(value));
  } catch {
    // Private mode or blocked storage: the notice simply shows again next time.
  }
  listeners.forEach((listener) => listener());
}

/**
 * A notice at the top of every admin page while a member has a new URGENT flag (over 280 lb or
 * carbs under 130 g). It is not a dialog: it never blocks the page. Closing it, or opening the
 * Flagged Members page, marks the current flags as seen; it comes back only when a newer member
 * is flagged. The sidebar badge keeps the live count either way.
 */
export function UrgentFlagsNotice({
  summary,
}: {
  summary: FlaggedSummary | null;
}) {
  const pathname = usePathname();
  // Read from this browser's storage; nothing is shown until it has been read (never on the server).
  const seenUpTo = useSyncExternalStore(subscribe, readAck, () => null);

  const latest = summary?.latestUrgentFlaggedAt
    ? new Date(summary.latestUrgentFlaggedAt).getTime()
    : 0;

  // Looking at the list counts as seeing the flags.
  useEffect(() => {
    if (pathname?.startsWith(FLAGGED_PAGE) && latest > 0) markSeen(latest);
  }, [pathname, latest]);

  if (
    !summary ||
    summary.urgentCount === 0 ||
    seenUpTo === null ||
    latest <= seenUpTo ||
    pathname?.startsWith(FLAGGED_PAGE)
  ) {
    return null;
  }

  const count = summary.urgentCount;
  return (
    <Alert
      severity="error"
      variant="outlined"
      role="status"
      onClose={() => markSeen(latest)}
      sx={{
        mb: 3,
        alignItems: "center",
        bgcolor: "#fff5f4",
        "& .MuiAlert-message": { width: "100%" },
      }}
    >
      <span
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
          justifyContent: "space-between",
        }}
      >
        <span>
          <strong>
            {count === 1
              ? "1 member needs a call."
              : `${count} members need a call.`}
          </strong>{" "}
          {count === 1 ? "She was" : "They were"} flagged over 280 lb or for
          carbs under 130 g, and an URGENT email was sent.
        </span>
        <Button
          component={NextLink}
          href={FLAGGED_PAGE}
          size="small"
          variant="contained"
          color="error"
          sx={{ whiteSpace: "nowrap" }}
        >
          Review flagged members
        </Button>
      </span>
    </Alert>
  );
}
