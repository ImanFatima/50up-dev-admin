"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { PageLoader } from "@/components/common/PageLoader";
import { getErrorMessage } from "@/lib/http/api-error";
import {
  FLAG_REASON_LABELS,
  listMemberActivityAttempts,
  type ActivityAttempt,
  type TypicalDay,
} from "@/lib/activity/activity-service";
import type { AuthUser } from "@/types/auth";

const PAGE_SIZE = 10;

// Fixed answer meanings; the labels members saw may have been reworded since.
const TYPICAL_DAY_TEXT: Record<TypicalDay, string> = {
  MOSTLY_SITTING: "Mostly sitting",
  MIX: "A mix",
  MOSTLY_ON_FEET: "Mostly on feet",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

interface MemberActivityHistoryDialogProps {
  /** Null closes the dialog. */
  user: AuthUser | null;
  onClose: () => void;
}

export function MemberActivityHistoryDialog({ user, onClose }: MemberActivityHistoryDialogProps) {
  return (
    <Dialog open={Boolean(user)} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        Activity checklist history
        {user && (
          <Typography variant="body2" color="text.secondary">
            {user.userName ? `${user.userName} · ` : ""}
            {user.email}
          </Typography>
        )}
      </DialogTitle>
      <DialogContent dividers>
        {/* Remounted per member so each opening starts from her first page. */}
        {user && <HistoryList key={user.id} userId={user.id} />}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * View-only by design: there is no admin control to set or change a member's activity level
 * (client decision) — it only ever comes from her own checklist.
 */
function HistoryList({ userId }: { userId: string }) {
  const [attempts, setAttempts] = useState<ActivityAttempt[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listMemberActivityAttempts(userId, 1, PAGE_SIZE)
      .then(({ attempts: first, meta }) => {
        if (cancelled) return;
        setAttempts(first);
        setHasMore(meta.hasNextPage);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, "Could not load the history."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function loadMore() {
    setLoading(true);
    try {
      const next = page + 1;
      const { attempts: more, meta } = await listMemberActivityAttempts(userId, next, PAGE_SIZE);
      setAttempts((prev) => [...prev, ...more]);
      setPage(next);
      setHasMore(meta.hasNextPage);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load the history."));
    } finally {
      setLoading(false);
    }
  }

  if (error) return <Alert severity="error">{error}</Alert>;
  if (loading && attempts.length === 0) return <PageLoader size="medium" />;
  if (attempts.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: "center" }}>
        <Typography color="text.secondary">She hasn&apos;t completed the activity checklist yet.</Typography>
      </Box>
    );
  }

  return (
    <>
      <TableContainer sx={{ overflowX: "auto" }}>
        <Table size="small" sx={{ minWidth: 1000 }}>
          <TableHead>
            <TableRow>
              <TableCell>Completed</TableCell>
              <TableCell>Answers (min / week)</TableCell>
              <TableCell>Typical day</TableCell>
              <TableCell>Level</TableCell>
              <TableCell align="right">Weight</TableCell>
              <TableCell>Goal</TableCell>
              <TableCell align="right">Calories</TableCell>
              <TableCell>Protein</TableCell>
              <TableCell>Carbs</TableCell>
              <TableCell>Fat</TableCell>
              <TableCell>Fiber</TableCell>
              <TableCell>Flags</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {attempts.map((a) => (
              <TableRow key={a.id}>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{dateFormatter.format(new Date(a.completedAt))}</TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {a.totalMinutes.toLocaleString()} total
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                    Strength {a.strengthMinutes} · Walking {a.walkingMinutes} · Other {a.otherExerciseMinutes} · Recreation{" "}
                    {a.recreationMinutes}
                  </Typography>
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{TYPICAL_DAY_TEXT[a.typicalDay]}</TableCell>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                    {a.activityLevelName} ({a.multiplier})
                  </Typography>
                  {a.bandLevelName !== a.activityLevelName && (
                    <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                      Minutes alone: {a.bandLevelName}
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="right">{a.weightLb} lb</TableCell>
                <TableCell>{a.goalName}</TableCell>
                <TableCell align="right">{a.calories.toLocaleString()}</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>
                  {a.protein.min}–{a.protein.max} g
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                    {a.proteinPerMealG} g / meal
                  </Typography>
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>
                  {a.carbs.min}–{a.carbs.max} g
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>
                  {a.fat.min}–{a.fat.max} g
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>
                  {a.fiber.min}–{a.fiber.max} g
                </TableCell>
                <TableCell>
                  <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5 }}>
                    {a.flagReasons.length === 0 ? (
                      <Typography variant="body2" color="text.secondary">
                        —
                      </Typography>
                    ) : (
                      a.flagReasons.map((reason) => <Chip key={reason} size="small" label={FLAG_REASON_LABELS[reason]} />)
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {hasMore && (
        <Box sx={{ textAlign: "center", pt: 2 }}>
          <Button onClick={loadMore} disabled={loading}>
            {loading ? "Loading…" : "Show more"}
          </Button>
        </Box>
      )}
    </>
  );
}
