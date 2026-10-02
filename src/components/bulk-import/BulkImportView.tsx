"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ApiError } from "@/lib/http/api-error";
import { listBulkImportJobs } from "@/lib/bulk-import/bulk-import-service";
import type { BulkImportJob } from "@/types/bulk-import";
import { PageLoader } from "@/components/common/PageLoader";
import { BulkImportUploadPanel } from "@/components/bulk-import/BulkImportUploadPanel";
import { BulkImportJobProgress } from "@/components/bulk-import/BulkImportJobProgress";
import { BulkImportJobsTable } from "@/components/bulk-import/BulkImportJobsTable";
import { BulkImportJobItemsDialog } from "@/components/bulk-import/BulkImportJobItemsDialog";

const PAGE_SIZE = 10;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; jobs: BulkImportJob[]; totalPages: number };

export function BulkImportView() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const activeJobId = searchParams.get("job");

  const [listState, setListState] = useState<ListState>({ status: "loading" });
  const [isFetching, startFetchTransition] = useTransition();
  const [itemsDialogJob, setItemsDialogJob] = useState<BulkImportJob | null>(null);

  function updateParams(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const queryString = next.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }

  const refetchJobs = useCallback(() => {
    startFetchTransition(async () => {
      try {
        const result = await listBulkImportJobs({ page, limit: PAGE_SIZE });
        setListState({ status: "success", jobs: result.jobs, totalPages: result.meta.totalPages });
      } catch (error) {
        setListState({
          status: "error",
          message: error instanceof ApiError ? error.message : "Unable to load import history.",
        });
      }
    });
  }, [page]);

  useEffect(() => {
    refetchJobs();
  }, [refetchJobs]);

  function handleUploaded(jobId: string) {
    updateParams({ job: jobId, page: undefined });
  }

  return (
    <Stack spacing={3}>
      <BulkImportUploadPanel onUploaded={handleUploaded} />

      {activeJobId && (
        <BulkImportJobProgress
          key={activeJobId}
          jobId={activeJobId}
          onViewItems={(job) => setItemsDialogJob(job)}
          onCompleted={refetchJobs}
        />
      )}

      <Paper variant="outlined" sx={{ borderRadius: "16px", overflow: "hidden" }}>
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Import History
          </Typography>
        </Box>

        {listState.status === "loading" && <PageLoader size="medium" />}

        {listState.status === "error" && (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">{listState.message}</Alert>
          </Box>
        )}

        {listState.status === "success" && listState.jobs.length === 0 && (
          <Box sx={{ p: 6, textAlign: "center" }}>
            <Typography color="text.secondary">No imports yet.</Typography>
          </Box>
        )}

        {listState.status === "success" && listState.jobs.length > 0 && (
          <Box sx={{ opacity: isFetching ? 0.6 : 1, transition: "opacity 0.15s ease" }}>
            <BulkImportJobsTable jobs={listState.jobs} onSelectJob={setItemsDialogJob} />
          </Box>
        )}

        {listState.status === "success" && listState.totalPages > 1 && (
          <Stack sx={{ alignItems: "center", py: 3 }}>
            <Pagination
              count={listState.totalPages}
              page={page}
              onChange={(_event, value) => updateParams({ page: String(value) })}
              color="primary"
              shape="rounded"
            />
          </Stack>
        )}
      </Paper>

      <BulkImportJobItemsDialog
        jobId={itemsDialogJob?.id ?? null}
        fileName={itemsDialogJob?.fileName ?? ""}
        onClose={() => setItemsDialogJob(null)}
      />
    </Stack>
  );
}
