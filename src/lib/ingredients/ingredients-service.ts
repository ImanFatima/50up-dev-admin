import { apiFetchEnvelope } from "@/lib/http/api-client";
import type { IngredientItem } from "@/types/grocery";

export interface ListIngredientsParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
}

export interface IngredientsListMeta {
  requestId: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface ListIngredientsResult {
  ingredients: IngredientItem[];
  meta: IngredientsListMeta;
}

/**
 * Flat search across every ingredient in the catalog (not scoped to one
 * grocery record) — used to populate the ingredient picker when building a
 * recipe's ingredient lines.
 */
export async function listIngredients(params: ListIngredientsParams = {}): Promise<ListIngredientsResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  if (params.categoryId) query.set("categoryId", params.categoryId);

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<IngredientItem[], IngredientsListMeta>(
    `/admin/ingredients${queryString ? `?${queryString}` : ""}`
  );

  return { ingredients: envelope.data, meta: envelope.meta };
}
