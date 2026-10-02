"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { LineChart } from "@mui/x-charts/LineChart";
import { ApiError } from "@/lib/http/api-error";
import { getQuestionChart } from "@/lib/survey-questions/survey-analytics-service";
import type { ChartView, QuestionChartResult } from "@/types/survey-analytics";
import type { SurveyQuestion } from "@/types/survey-question";
import { PageLoader } from "@/components/common/PageLoader";
import { UserPickerAutocomplete, type UserOption } from "@/components/growing-up/analytics/UserPickerAutocomplete";
import { createWeekRangeAxisTooltip } from "@/components/growing-up/analytics/WeekRangeAxisTooltip";

interface QuestionChartViewProps {
  question: SurveyQuestion;
}

type ChartResultState = { status: "error"; message: string } | { status: "success"; result: QuestionChartResult };

const VIEW_OPTIONS: { value: ChartView; label: string }[] = [
  { value: "DAY", label: "Day" },
  { value: "WEEK", label: "Week" },
  { value: "MONTH", label: "Month" },
];

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Sequential axis tick labels (D1, D2, ... / W1, W2, ... / M1, M2, ...) instead of raw dates — points are already ordered chronologically by the backend. The real date (and, in WEEK view, the range it spans) shows on hover via the custom tooltip below. */
const AXIS_LABEL_PREFIX: Record<ChartView, string> = { DAY: "D", WEEK: "W", MONTH: "M" };

/**
 * Requires a specific user (the backend endpoint is keyed by userId), so
 * this always starts with a user search rather than loading anything by
 * default. Re-fetches whenever user/view/from/to change — the bucketing is
 * computed server-side per request, not something to reslice client-side.
 */
export function QuestionChartView({ question }: QuestionChartViewProps) {
  const [user, setUser] = useState<UserOption | null>(null);
  const [view, setView] = useState<ChartView>("WEEK");
  // Default range covers the user's whole history: from their signup date to today.
  const [from, setFrom] = useState(() => isoDate(new Date()));
  const [to, setTo] = useState(() => isoDate(new Date()));
  // null until the first fetch for the current user resolves — kept separate
  // from "loading" so a param change doesn't blank out the chart mid-refetch.
  const [chartState, setChartState] = useState<ChartResultState | null>(null);
  const [isFetching, startFetchTransition] = useTransition();

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    startFetchTransition(async () => {
      try {
        const result = await getQuestionChart(question.id, { userId: user.id, view, from, to });
        if (!cancelled) setChartState({ status: "success", result });
      } catch (error) {
        if (!cancelled) {
          setChartState({
            status: "error",
            message: error instanceof ApiError ? error.message : "Unable to load chart data.",
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [question.id, user, view, from, to, startFetchTransition]);

  const hasData =
    chartState?.status === "success" && chartState.result.points.some((point) => point.value !== null);

  const points = useMemo(
    () => (chartState?.status === "success" ? chartState.result.points : []),
    [chartState]
  );
  const axisPrefix = AXIS_LABEL_PREFIX[view];
  const tickLabelByDate = new Map(points.map((point, index) => [point.periodStart, `${axisPrefix}${index + 1}`]));
  const axisTooltipComponent = useMemo(
    () => createWeekRangeAxisTooltip(view, points, axisPrefix),
    [view, points, axisPrefix]
  );

  function handleUserChange(nextUser: UserOption | null) {
    setUser(nextUser);
    if (nextUser) {
      setFrom(isoDate(new Date(nextUser.createdAt)));
      setTo(isoDate(new Date()));
    }
  }

  return (
    <Stack spacing={3}>
      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ alignItems: { sm: "center" }, flexWrap: "wrap" }}
        >
          <UserPickerAutocomplete value={user} onChange={handleUserChange} />
          <ToggleButtonGroup
            value={view}
            exclusive
            size="small"
            onChange={(_event, nextView: ChartView | null) => {
              if (!nextView) return;
              setView(nextView);
            }}
          >
            {VIEW_OPTIONS.map((option) => (
              <ToggleButton key={option.value} value={option.value}>
                {option.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <TextField
            label="From"
            type="date"
            size="small"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="To"
            type="date"
            size="small"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3, minHeight: 340 }}>
        {!user && (
          <Typography color="text.secondary" sx={{ textAlign: "center", py: 6 }}>
            Search for a user above to see their trend.
          </Typography>
        )}
        {user && isFetching && <PageLoader size="medium" />}
        {user && !isFetching && chartState?.status === "error" && <Alert severity="error">{chartState.message}</Alert>}
        {user && !isFetching && chartState?.status === "success" && !hasData && (
          <Typography color="text.secondary" sx={{ textAlign: "center", py: 6 }}>
            No data for this user in the selected range.
          </Typography>
        )}
        {user && !isFetching && chartState?.status === "success" && hasData && (
          <LineChart
            height={340}
            series={[
              {
                data: chartState.result.points.map((point) => point.value),
                label: chartState.result.unit
                  ? `${chartState.result.text} (${chartState.result.unit})`
                  : chartState.result.text,
                connectNulls: false,
                showMark: true,
              },
            ]}
            xAxis={[
              {
                data: chartState.result.points.map((point) => point.periodStart),
                scaleType: "point",
                valueFormatter: (value) => tickLabelByDate.get(value) ?? value,
              },
            ]}
            slots={{ tooltip: axisTooltipComponent }}
          />
        )}
      </Paper>
    </Stack>
  );
}
