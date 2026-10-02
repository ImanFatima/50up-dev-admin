import { apiFetch, apiFetchEnvelope } from "@/lib/http/api-client";
import type { Category, CategoryStatus, CategoryType } from "@/types/category";

export interface ListCategoriesParams {
  page?: number;
  limit?: number;
  type?: CategoryType;
  status?: CategoryStatus;
  search?: string;
}

export interface CategoryTypeCounts {
  recipe: number;
  grocery: number;
  addon: number;
}

export interface CategoriesListMeta {
  requestId: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  /** Full counts per type across all categories, independent of the current filters/page. */
  counts: CategoryTypeCounts;
}

export interface ListCategoriesResult {
  categories: Category[];
  meta: CategoriesListMeta;
}

export async function listCategories(params: ListCategoriesParams = {}): Promise<ListCategoriesResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.type) query.set("type", params.type);
  if (params.status) query.set("status", params.status);
  if (params.search) query.set("search", params.search);

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<Category[], CategoriesListMeta>(
    `/admin/categories${queryString ? `?${queryString}` : ""}`
  );

  return { categories: envelope.data, meta: envelope.meta };
}

export function createCategory(input: { name: string; type: CategoryType }): Promise<Category> {
  return apiFetch<Category>("/admin/categories", {
    method: "POST",
    body: input,
  });
}

export function updateCategory(
  id: string,
  patch: { name?: string; status?: CategoryStatus }
): Promise<Category> {
  return apiFetch<Category>(`/admin/categories/${id}`, {
    method: "PATCH",
    body: patch,
  });
}

/**
 * The "selection list" endpoint — active-only, unpaginated, sorted by name.
 * Used to populate a category picker (e.g. when creating a grocery ingredient),
 * not the admin management list.
 */
export function listCategoriesForSelection(type: CategoryType): Promise<Category[]> {
  return apiFetch<Category[]>(`/categories?type=${type}`);
}

/**
 * Permanent delete — distinct from deactivating. Fails with 409 if the
 * category (or, for a grocery category, ingredients under it) is still
 * referenced by a recipe; the backend doesn't pre-check this, so callers
 * must attempt the delete and handle that response.
 */
export function deleteCategory(id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/admin/categories/${id}`, {
    method: "DELETE",
  });
}
