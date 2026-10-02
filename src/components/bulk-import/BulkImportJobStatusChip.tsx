import Chip from "@mui/material/Chip";
import type { BulkImportJobStatus } from "@/types/bulk-import";

const STATUS_CONFIG: Record<BulkImportJobStatus, { label: string; color: "default" | "info" | "success" }> = {
  PENDING: { label: "Pending", color: "default" },
  RUNNING: { label: "Running", color: "info" },
  COMPLETED: { label: "Completed", color: "success" },
};

interface BulkImportJobStatusChipProps {
  status: BulkImportJobStatus;
}

export function BulkImportJobStatusChip({ status }: BulkImportJobStatusChipProps) {
  const config = STATUS_CONFIG[status];
  return (
    <Chip
      label={config.label}
      size="small"
      color={config.color}
      variant="outlined"
      sx={{ fontWeight: 600, borderRadius: "8px" }}
    />
  );
}
