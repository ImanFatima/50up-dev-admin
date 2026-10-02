export interface MostSelectedRecipe {
  recipeId: string;
  name: string;
  selectionCount: number;
}

export interface DashboardSummary {
  totalUsers: number;
  totalActiveUsers: number;
  totalRecipes: number;
  totalIngredients: number;
  totalGroceryListItems: number;
  /** Up to 10 entries, sorted by selectionCount descending — no client-side sorting needed. Empty on fresh installs. */
  mostSelectedRecipes: MostSelectedRecipe[];
}

export type DashboardChartView = "DAY" | "WEEK" | "MONTH";

export interface DashboardChartPoint {
  periodStart: string;
  /** Zero-filled — every bucket in the requested range is present, safe to plot directly. */
  count: number;
}

export interface DashboardChartResult {
  points: DashboardChartPoint[];
}
