export const HAND_PORTION_OPTIONS = ["Palm", "Fist", "Cupped Hand", "Thumb", "Handful"] as const;
export type HandPortion = (typeof HAND_PORTION_OPTIONS)[number];

export interface RecipeIngredientLine {
  ingredientId: string;
  quantity: number;
  /** Free-text label the admin picked/typed for this line (e.g. "gram", "large", "cup") — the backend no longer validates against a fixed set, just 1-20 chars. */
  unit: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

/** A recipe can belong to more than one category; the first id in an order-sensitive list is the "primary" category used for Drive image folder resolution. */
export interface CategorySummary {
  id: string;
  name: string;
}

/** Response shape from create/update/copy/image endpoints — no resolved category/ingredient names, just ids. */
export interface Recipe {
  id: string;
  name: string;
  /** Order-sensitive — the first id is the primary category. */
  categoryIds: string[];
  handPortion: HandPortion | null;
  servingCount: number;
  /** Freeform display text (e.g. "4-6 servings") — independent of servingCount, not used in any calculation. */
  servingSize: string | null;
  isAddon: boolean;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  ingredients: RecipeIngredientLine[];
  description: string | null;
  chefTip: string | null;
  coachInsight: string | null;
  instructions: string | null;
  storageInfo: string | null;
  imageUrl: string | null;
  createdAt: string;
}

export interface RecipeIngredientLineDetail extends RecipeIngredientLine {
  ingredientName: string;
}

/** GET /admin/recipes/:id response — the full Recipe shape plus resolved category names, so no separate client-side category/ingredient name lookup is needed when editing. `categories` is order-sensitive — the first entry is the primary category. */
export interface RecipeDetail extends Omit<Recipe, "ingredients" | "categoryIds"> {
  categories: CategorySummary[];
  ingredients: RecipeIngredientLineDetail[];
}

/** GET /admin/recipes (list) response — a slimmer row shape; full details (chefTip, instructions, ingredients, etc.) require a separate RecipeDetail fetch. `categories` is order-sensitive — the first entry is the primary category. */
export interface RecipeListItem {
  id: string;
  name: string;
  imageUrl: string | null;
  categories: CategorySummary[];
  isAddon: boolean;
  servingCount: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  ingredientCount: number;
  createdAt: string;
}

export const RECIPE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const RECIPE_IMAGE_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
