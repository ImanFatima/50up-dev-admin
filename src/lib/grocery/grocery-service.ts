import { apiFetch, apiFetchEnvelope } from "@/lib/http/api-client";
import type { IngredientRecord } from "@/types/grocery";

export interface ListIngredientRecordsParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface IngredientRecordsListMeta {
  requestId: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface ListIngredientRecordsResult {
  records: IngredientRecord[];
  meta: IngredientRecordsListMeta;
}

export async function listIngredientRecords(
  params: ListIngredientRecordsParams = {}
): Promise<ListIngredientRecordsResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<IngredientRecord[], IngredientRecordsListMeta>(
    `/admin/ingredient-records${queryString ? `?${queryString}` : ""}`
  );

  return { records: envelope.data, meta: envelope.meta };
}

export interface NewIngredientItemInput {
  name: string;
  categoryId: string;
}

/**
 * Every item becomes its own record server-side — there's no "list"
 * grouping anymore. This just lets an admin submit several at once; each
 * one fans out to a separate POST-equivalent record under the hood. No
 * record data comes back, just a confirmation message — re-fetch the list
 * to show the new record(s).
 */
export function createIngredientRecords(items: NewIngredientItemInput[]): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/admin/ingredient-records", {
    method: "POST",
    body: { items },
  });
}

/** A record is always exactly one ingredient now — this edits that ingredient's name/category directly. Both optional; send only what changed. */
export function updateIngredientRecord(
  id: string,
  patch: { name?: string; categoryId?: string }
): Promise<IngredientRecord> {
  return apiFetch<IngredientRecord>(`/admin/ingredient-records/${id}`, {
    method: "PATCH",
    body: patch,
  });
}

export function deleteIngredientRecord(id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/admin/ingredient-records/${id}`, {
    method: "DELETE",
  });
}
