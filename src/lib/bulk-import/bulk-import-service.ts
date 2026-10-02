import { apiFetch, apiFetchBlob, apiFetchEnvelope } from "@/lib/http/api-client";
import type { BulkImportItemStatus, BulkImportJob, BulkImportJobItem } from "@/types/bulk-import";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface UploadBulkImportResult {
  jobId: string;
  totalItems: number;
}

export function uploadBulkImportFile(file: File): Promise<UploadBulkImportResult> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<UploadBulkImportResult>("/admin/bulk-import/recipes", {
    method: "POST",
    body: formData,
  });
}

export function getBulkImportJob(jobId: string): Promise<BulkImportJob> {
  return apiFetch<BulkImportJob>(`/admin/bulk-import/jobs/${jobId}`);
}

export interface ListBulkImportJobsParams {
  page?: number;
  limit?: number;
}

export interface ListBulkImportJobsResult {
  jobs: BulkImportJob[];
  meta: PaginationMeta;
}

export async function listBulkImportJobs(
  params: ListBulkImportJobsParams = {}
): Promise<ListBulkImportJobsResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<BulkImportJob[], PaginationMeta>(
    `/admin/bulk-import/jobs${queryString ? `?${queryString}` : ""}`
  );
  return { jobs: envelope.data, meta: envelope.meta };
}

export interface ListBulkImportJobItemsParams {
  page?: number;
  limit?: number;
  status?: BulkImportItemStatus;
}

export interface ListBulkImportJobItemsResult {
  items: BulkImportJobItem[];
  meta: PaginationMeta;
}

export async function listBulkImportJobItems(
  jobId: string,
  params: ListBulkImportJobItemsParams = {}
): Promise<ListBulkImportJobItemsResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.status) query.set("status", params.status);

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<BulkImportJobItem[], PaginationMeta>(
    `/admin/bulk-import/jobs/${jobId}/items${queryString ? `?${queryString}` : ""}`
  );
  return { items: envelope.data, meta: envelope.meta };
}

/** Safe to call on any job — a no-op if it already completed. Manual fallback for a stalled job; the server also auto-resumes on restart. */
export function resumeBulkImportJob(jobId: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/admin/bulk-import/jobs/${jobId}/resume`, {
    method: "POST",
  });
}

async function downloadFile(path: string, filename: string): Promise<void> {
  const blob = await apiFetchBlob(path);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export type BulkImportExportFormat = "csv" | "xlsx" | "pdf";

function todayDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Downloads the current recipe catalog. csv/xlsx include each recipe's `id`
 * and are re-importable; pdf is a read-only, formatted-for-humans export and
 * is never accepted by the importer.
 */
export function exportBulkImportRecipes(format: BulkImportExportFormat = "csv"): Promise<void> {
  const path =
    format === "csv"
      ? "/admin/bulk-import/recipes/export"
      : `/admin/bulk-import/recipes/export?format=${format}`;
  return downloadFile(path, `recipes-export-${todayDateStamp()}.${format}`);
}

/** Downloads a blank CSV template (header row + one example row) for admins starting from scratch. */
export function downloadBulkImportTemplate(): Promise<void> {
  return downloadFile("/admin/bulk-import/recipes/template", "recipe-import-template.csv");
}
