export type IngredientStatus = "ACTIVE" | "INACTIVE";

export interface IngredientItem {
  id: string;
  name: string;
  categoryId: string;
  status: IngredientStatus;
}

export interface IngredientRecord {
  id: string;
  title: string;
  items: IngredientItem[];
  createdAt: string;
}
