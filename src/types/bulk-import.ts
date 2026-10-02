export type BulkImportJobStatus = "PENDING" | "RUNNING" | "COMPLETED";
export type BulkImportItemStatus = "PENDING" | "COMPLETED" | "FAILED" | "SKIPPED";

export interface BulkImportJob {
  id: string;
  fileName: string;
  status: BulkImportJobStatus;
  totalItems: number;
  completedItems: number;
  failedItems: number;
  skippedItems: number;
  pendingItems: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface BulkImportJobItem {
  id: string;
  itemIndex: number;
  recipeName: string;
  status: BulkImportItemStatus;
  errorMessage: string | null;
  resultRecipeId: string | null;
  processedAt: string | null;
}

export const BULK_IMPORT_MAX_BYTES = 20 * 1024 * 1024;
