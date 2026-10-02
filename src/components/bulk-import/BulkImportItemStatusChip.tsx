import Chip from "@mui/material/Chip";
import type { BulkImportItemStatus } from "@/types/bulk-import";

const STATUS_CONFIG: Record<
  BulkImportItemStatus,
  { label: string; color: "default" | "success" | "error" | "warning" }
> = {
  PENDING: { label: "Pending", color: "default" },
  COMPLETED: { label: "Completed", color: "success" },
  FAILED: { label: "Failed", color: "error" },
  SKIPPED: { label: "Skipped", color: "warning" },
};

interface BulkImportItemStatusChipProps {
  status: BulkImportItemStatus;
}

export function BulkImportItemStatusChip({ status }: BulkImportItemStatusChipProps) {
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
