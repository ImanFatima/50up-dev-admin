"use client";

import { useEffect, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CloseIcon from "@mui/icons-material/Close";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Pagination from "@mui/material/Pagination";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { ApiError } from "@/lib/http/api-error";
import { listBulkImportJobItems } from "@/lib/bulk-import/bulk-import-service";
import type { BulkImportItemStatus, BulkImportJobItem } from "@/types/bulk-import";
import { PageLoader } from "@/components/common/PageLoader";
import { BulkImportItemStatusChip } from "@/components/bulk-import/BulkImportItemStatusChip";

const PAGE_SIZE = 20;

type StatusFilter = BulkImportItemStatus | "ALL";

const STATUS_FILTERS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "ALL" },
  { label: "Failed", value: "FAILED" },
  { label: "Skipped", value: "SKIPPED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Pending", value: "PENDING" },
];

interface BulkImportJobItemsDialogProps {
  jobId: string | null;
  fileName: string;
  onClose: () => void;
}

type ItemsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; items: BulkImportJobItem[]; totalPages: number };

/** Shell only — the stateful content is a separate component keyed by jobId below, so opening a different job always starts from page 1 / no filter instead of carrying over the previous job's state. */
export function BulkImportJobItemsDialog({ jobId, fileName, onClose }: BulkImportJobItemsDialogProps) {
  return (
    <Dialog open={Boolean(jobId)} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }} noWrap>
            Import items
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {fileName}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      {jobId && <BulkImportJobItemsContent key={jobId} jobId={jobId} />}
    </Dialog>
  );
}

function BulkImportJobItemsContent({ jobId }: { jobId: string }) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [itemsState, setItemsState] = useState<ItemsState>({ status: "loading" });
  const [isFetching, startFetchTransition] = useTransition();

  useEffect(() => {
    startFetchTransition(async () => {
      try {
        const result = await listBulkImportJobItems(jobId, {
          page,
          limit: PAGE_SIZE,
          status: statusFilter === "ALL" ? undefined : statusFilter,
        });
        setItemsState({ status: "success", items: result.items, totalPages: result.meta.totalPages });
      } catch (error) {
        setItemsState({
          status: "error",
          message: error instanceof ApiError ? error.message : "Unable to load import items.",
        });
      }
    });
  }, [jobId, page, statusFilter]);

  function handleStatusFilterChange(value: StatusFilter) {
    setStatusFilter(value);
    setPage(1);
  }

  return (
    <DialogContent dividers sx={{ p: 0 }}>
      <Tabs
        value={statusFilter}
        onChange={(_event, value: StatusFilter) => handleStatusFilterChange(value)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}
      >
        {STATUS_FILTERS.map((filter) => (
          <Tab key={filter.value} label={filter.label} value={filter.value} />
        ))}
      </Tabs>

      {itemsState.status === "loading" && <PageLoader size="medium" />}

      {itemsState.status === "error" && (
        <Box sx={{ p: 3 }}>
          <Alert severity="error">{itemsState.message}</Alert>
        </Box>
      )}

      {itemsState.status === "success" && itemsState.items.length === 0 && (
        <Box sx={{ p: 6, textAlign: "center" }}>
          <Typography color="text.secondary">No items match this filter.</Typography>
        </Box>
      )}

      {itemsState.status === "success" && itemsState.items.length > 0 && (
        <Box sx={{ opacity: isFetching ? 0.6 : 1, transition: "opacity 0.15s ease" }}>
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Recipe</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Details</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {itemsState.items.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {item.itemIndex + 1}
                      </Typography>
                    </TableCell>
                    <TableCell>{item.recipeName}</TableCell>
                    <TableCell>
                      <BulkImportItemStatusChip status={item.status} />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {item.errorMessage ?? "—"}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {itemsState.status === "success" && itemsState.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", py: 3 }}>
          <Pagination
            count={itemsState.totalPages}
            page={page}
            onChange={(_event, value) => setPage(value)}
            color="primary"
            shape="rounded"
          />
        </Stack>
      )}
    </DialogContent>
  );
}
