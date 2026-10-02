import { apiFetch, apiFetchEnvelope } from "@/lib/http/api-client";
import type { HandPortion, Recipe, RecipeDetail, RecipeListItem } from "@/types/recipe";

export interface RecipeIngredientLineInput {
  ingredientId: string;
  quantity: number;
  unit: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface RecipeFormPayload {
  name: string;
  /** Order-sensitive — the first id is used as the primary category for Drive image folder resolution. */
  categoryIds: string[];
  handPortion?: HandPortion | "" | null;
  servingCount: number;
  servingSize?: string;
  isAddon: boolean;
  ingredients: RecipeIngredientLineInput[];
  description?: string;
  chefTip?: string;
  coachInsight?: string;
  instructions?: string;
  storageInfo?: string;
}

export interface ListRecipesParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  isAddon?: boolean;
}

export interface RecipesListMeta {
  requestId: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface ListRecipesResult {
  recipes: RecipeListItem[];
  meta: RecipesListMeta;
}

export async function listRecipes(params: ListRecipesParams = {}): Promise<ListRecipesResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.isAddon !== undefined) query.set("isAddon", String(params.isAddon));

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<RecipeListItem[], RecipesListMeta>(
    `/admin/recipes${queryString ? `?${queryString}` : ""}`
  );

  return { recipes: envelope.data, meta: envelope.meta };
}

/** GET /admin/recipes/:id — full detail, including resolved categoryName/ingredientName, used to populate the edit dialog. */
export function getRecipe(id: string): Promise<RecipeDetail> {
  return apiFetch<RecipeDetail>(`/admin/recipes/${id}`);
}

export function createRecipe(input: RecipeFormPayload): Promise<Recipe> {
  return apiFetch<Recipe>("/admin/recipes", {
    method: "POST",
    body: input,
  });
}

/**
 * PATCH /admin/recipes/:id — details and/or a full ingredient replacement.
 * Sending `ingredients` here recomputes the recipe's totals server-side.
 */
export function updateRecipeDetails(id: string, patch: Partial<RecipeFormPayload>): Promise<Recipe> {
  return apiFetch<Recipe>(`/admin/recipes/${id}`, {
    method: "PATCH",
    body: patch,
  });
}

export function deleteRecipe(id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/admin/recipes/${id}`, {
    method: "DELETE",
  });
}

/**
 * Duplicates a recipe server-side — same fields/ingredients/macros/description
 * (and its own copy of the image, if any) under a new id, named "<name>-Copy".
 */
export function copyRecipe(id: string): Promise<Recipe> {
  return apiFetch<Recipe>(`/admin/recipes/${id}/copy`, {
    method: "POST",
  });
}

/** Separate from create/update — the recipe must already exist since the upload is keyed by its id. */
export function uploadRecipeImage(id: string, file: File): Promise<Recipe> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<Recipe>(`/admin/recipes/${id}/image`, {
    method: "POST",
    body: formData,
  });
}

export function deleteRecipeImage(id: string): Promise<Recipe> {
  return apiFetch<Recipe>(`/admin/recipes/${id}/image`, {
    method: "DELETE",
  });
}
