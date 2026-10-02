"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ApiError } from "@/lib/http/api-error";
import { getBulkImportJob, resumeBulkImportJob } from "@/lib/bulk-import/bulk-import-service";
import type { BulkImportJob } from "@/types/bulk-import";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { BulkImportJobStatusChip } from "@/components/bulk-import/BulkImportJobStatusChip";

const POLL_INTERVAL_MS = 1500;
// ~12s of an unchanged pendingItems count while RUNNING before offering the manual resume fallback.
const STALL_THRESHOLD_POLLS = 8;

interface BulkImportJobProgressProps {
  jobId: string;
  onViewItems: (job: BulkImportJob) => void;
  /** Fired once, the first time this job is observed reaching COMPLETED — lets the history table refetch. */
  onCompleted?: () => void;
}

/** Callers must render this with `key={jobId}` so switching jobs remounts it with fresh state instead of reusing stale polling state from a previous job. */
export function BulkImportJobProgress({ jobId, onViewItems, onCompleted }: BulkImportJobProgressProps) {
  const [job, setJob] = useState<BulkImportJob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isResuming, setIsResuming] = useState(false);
  const [isStalled, setIsStalled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout>;
    let stalledPolls = 0;
    let lastPendingItems: number | null = null;
    let notifiedCompleted = false;

    async function poll() {
      try {
        const result = await getBulkImportJob(jobId);
        if (cancelled) return;
        setJob(result);

        if (result.status === "RUNNING") {
          stalledPolls = lastPendingItems === result.pendingItems ? stalledPolls + 1 : 0;
          lastPendingItems = result.pendingItems;
          setIsStalled(stalledPolls >= STALL_THRESHOLD_POLLS);
        } else {
          setIsStalled(false);
        }

        if (result.status === "COMPLETED") {
          if (!notifiedCompleted) {
            notifiedCompleted = true;
            onCompleted?.();
          }
          return;
        }
      } catch (pollError) {
        if (!cancelled) {
          setError(pollError instanceof ApiError ? pollError.message : "Unable to load import progress.");
        }
        return;
      }

      if (!cancelled) {
        timeoutId = setTimeout(poll, POLL_INTERVAL_MS);
      }
    }

    void poll();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [jobId, onCompleted]);

  async function handleResume() {
    setIsResuming(true);
    try {
      await resumeBulkImportJob(jobId);
      setIsStalled(false);
    } catch (resumeError) {
      setError(resumeError instanceof ApiError ? resumeError.message : "Unable to resume the import.");
    } finally {
      setIsResuming(false);
    }
  }

  if (error) {
    return (
      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Paper>
    );
  }

  if (!job) {
    return (
      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3, display: "flex", justifyContent: "center" }}>
        <LoadingSpinner size="medium" />
      </Paper>
    );
  }

  const processed = job.completedItems + job.failedItems + job.skippedItems;
  const progressPercent = job.totalItems > 0 ? Math.round((processed / job.totalItems) * 100) : 0;

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
      <Stack spacing={2}>
        <Stack
          direction="row"
          sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}
        >
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700 }} noWrap>
              {job.fileName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {processed} of {job.totalItems} processed
            </Typography>
          </Stack>
          <BulkImportJobStatusChip status={job.status} />
        </Stack>

        <LinearProgress variant="determinate" value={progressPercent} sx={{ height: 8, borderRadius: 999 }} />

        <Stack direction="row" spacing={3} sx={{ flexWrap: "wrap" }}>
          <Typography variant="body2" color="success.main">
            {job.completedItems} completed
          </Typography>
          <Typography variant="body2" color="error.main">
            {job.failedItems} failed
          </Typography>
          <Typography variant="body2" color="warning.main">
            {job.skippedItems} skipped
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {job.pendingItems} pending
          </Typography>
        </Stack>

        {isStalled && (
          <Alert
            severity="warning"
            action={
              <Button color="inherit" size="small" onClick={handleResume} disabled={isResuming}>
                {isResuming ? <LoadingSpinner size="small" color="inherit" /> : "Resume"}
              </Button>
            }
          >
            This import hasn&apos;t made progress in a while. It usually resumes on its own, but you
            can trigger it manually.
          </Alert>
        )}

        <Box>
          <Button variant="outlined" onClick={() => onViewItems(job)} sx={{ borderRadius: 999 }}>
            View items
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
