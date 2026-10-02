"use client";

import { useEffect, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { BarChart } from "@mui/x-charts/BarChart";
import type { DashboardChartResult, DashboardChartView } from "@/types/dashboard";
import { PageLoader } from "@/components/common/PageLoader";
import { EmptyChartState } from "@/components/dashboard/EmptyChartState";

interface DashboardChartPanelProps {
  title: string;
  seriesLabel: string;
  emptyMessage: string;
  fetchChart: (params: { view: DashboardChartView }) => Promise<DashboardChartResult>;
}

const VIEW_OPTIONS: { value: DashboardChartView; label: string }[] = [
  { value: "DAY", label: "Day" },
  { value: "WEEK", label: "Week" },
  { value: "MONTH", label: "Month" },
];

type ChartState = { status: "error"; message: string } | { status: "success"; result: DashboardChartResult };

/** "2026-08-21" -> "21 August, 2026". */
function formatAxisDate(periodStart: string): string {
  const date = new Date(`${periodStart}T00:00:00`);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "long" });
  const year = date.getFullYear();
  return `${day} ${month}, ${year}`;
}

/** Shared Growth/Activities panel — a view toggle plus a bar chart, both endpoints share the same points shape and query params. */
export function DashboardChartPanel({ title, seriesLabel, emptyMessage, fetchChart }: DashboardChartPanelProps) {
  const [view, setView] = useState<DashboardChartView>("DAY");
  const [state, setState] = useState<ChartState | null>(null);
  const [isFetching, startFetchTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    startFetchTransition(async () => {
      try {
        const result = await fetchChart({ view });
        if (!cancelled) setState({ status: "success", result });
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : `Unable to load ${title.toLowerCase()} data.`,
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
    // fetchChart identity is stable per caller (defined at module scope in dashboard-service), so `view` is the only real dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const isEmpty = state?.status === "success" && state.result.points.length === 0;

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3, flex: 1, minWidth: 0 }}>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1, mb: 1 }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        <ToggleButtonGroup
          value={view}
          exclusive
          size="small"
          onChange={(_event, next: DashboardChartView | null) => {
            if (next) setView(next);
          }}
        >
          {VIEW_OPTIONS.map((option) => (
            <ToggleButton key={option.value} value={option.value}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      {isFetching && !state && <PageLoader size="medium" />}
      {state?.status === "error" && <Alert severity="error">{state.message}</Alert>}
      {isEmpty && <EmptyChartState message={emptyMessage} />}
      {state?.status === "success" && !isEmpty && (
        <BarChart
          height={280}
          series={[{ data: state.result.points.map((point) => point.count), label: seriesLabel }]}
          xAxis={[
            {
              data: state.result.points.map((point) => point.periodStart),
              scaleType: "band",
              valueFormatter: formatAxisDate,
            },
          ]}
        />
      )}
    </Paper>
  );
}
