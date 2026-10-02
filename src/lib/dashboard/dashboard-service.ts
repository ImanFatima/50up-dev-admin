import { apiFetch } from "@/lib/http/api-client";
import type { DashboardChartResult, DashboardChartView, DashboardSummary } from "@/types/dashboard";

export function getDashboardSummary(): Promise<DashboardSummary> {
  return apiFetch<DashboardSummary>("/admin/dashboard");
}

export interface DashboardChartParams {
  view?: DashboardChartView;
  from?: string;
  to?: string;
}

function buildChartQuery(params: DashboardChartParams): string {
  const query = new URLSearchParams();
  if (params.view) query.set("view", params.view);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  const queryString = query.toString();
  return queryString ? `?${queryString}` : "";
}

/** New-signup counts, bucketed by day/week/month. No params defaults to the last 30 days, daily. */
export function getDashboardGrowth(params: DashboardChartParams = {}): Promise<DashboardChartResult> {
  return apiFetch<DashboardChartResult>(`/admin/dashboard/growth${buildChartQuery(params)}`);
}

/** Meal-plan + add-on entry counts, bucketed the same way — the closest available proxy for planning activity. */
export function getDashboardActivities(params: DashboardChartParams = {}): Promise<DashboardChartResult> {
  return apiFetch<DashboardChartResult>(`/admin/dashboard/activities${buildChartQuery(params)}`);
}
