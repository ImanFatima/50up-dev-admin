"use client";

import { ChartsTooltipContainer, useAxesTooltip } from "@mui/x-charts/ChartsTooltip";
import { ChartsLabelMark } from "@mui/x-charts/ChartsLabel";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ChartPoint, ChartView } from "@/types/survey-analytics";

/** "2026-07-20" -> "20, Jul" (no year — used for the compact range subtitle). */
function formatShortDate(periodStart: string): string {
  const date = new Date(`${periodStart}T00:00:00`);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "short" });
  return `${day}, ${month}`;
}

/** "2026-07-20" -> "20, Jul 2026" — the tooltip's main header. */
function formatFullDate(periodStart: string): string {
  const date = new Date(`${periodStart}T00:00:00`);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "short" });
  const year = date.getFullYear();
  return `${day}, ${month} ${year}`;
}

/**
 * Builds a custom axis-tooltip component for the line chart. In WEEK view,
 * adds a subtitle below the date showing which two ticks this point spans
 * (e.g. "W1-W2") and the actual date range between them (e.g. "13, Jul to
 * 20, Jul") — Day/Month views keep the plain date-only header.
 *
 * A factory rather than a plain component because the tooltip is rendered
 * by the chart's internal machinery with no way to pass it extra props —
 * closing over `points`/`view`/`axisPrefix` from the call site is the only
 * way to get that context in. Callers should memoize the result (it needs a
 * stable identity across re-renders that don't change these inputs).
 */
export function createWeekRangeAxisTooltip(view: ChartView, points: ChartPoint[], axisPrefix: string) {
  return function WeekRangeAxisTooltip() {
    const tooltipData = useAxesTooltip();
    if (!tooltipData) return null;

    return (
      <ChartsTooltipContainer trigger="axis">
        {tooltipData.map(({ axisId, dataIndex, seriesItems }) => {
          const currentPoint = points[dataIndex];
          const previousPoint = dataIndex > 0 ? points[dataIndex - 1] : null;
          if (!currentPoint) return null;

          return (
            <Paper key={axisId} elevation={4} sx={{ p: 1.5, borderRadius: "10px", minWidth: 200 }}>
              <Stack spacing={0.25} sx={{ mb: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {formatFullDate(currentPoint.periodStart)}
                </Typography>
                {view === "WEEK" && previousPoint && (
                  <Typography variant="caption" color="text.secondary">
                    {axisPrefix}
                    {dataIndex}-{axisPrefix}
                    {dataIndex + 1} ({formatShortDate(previousPoint.periodStart)} to{" "}
                    {formatShortDate(currentPoint.periodStart)})
                  </Typography>
                )}
              </Stack>
              <Stack spacing={0.5}>
                {seriesItems.map((seriesItem) => (
                  <Stack key={seriesItem.seriesId} direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <ChartsLabelMark color={seriesItem.color} type={seriesItem.markType} />
                    <Typography variant="body2">{seriesItem.formattedLabel}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, ml: "auto" }}>
                      {seriesItem.formattedValue}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          );
        })}
      </ChartsTooltipContainer>
    );
  };
}
