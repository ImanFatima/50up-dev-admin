export type CategoryType = "RECIPE" | "GROCERY" | "ADDON";
export type CategoryStatus = "ACTIVE" | "INACTIVE";

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  status: CategoryStatus;
  createdAt: string;
}
