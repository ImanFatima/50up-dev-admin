"use client";

import { useEffect, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { BarChart } from "@mui/x-charts/BarChart";
import { ApiError } from "@/lib/http/api-error";
import { getQuestionDistribution } from "@/lib/survey-questions/survey-analytics-service";
import type { QuestionDistributionResult } from "@/types/survey-analytics";
import type { SurveyQuestion } from "@/types/survey-question";
import { PageLoader } from "@/components/common/PageLoader";

interface QuestionDistributionViewProps {
  question: SurveyQuestion;
}

type DistributionResultState = { status: "error"; message: string } | { status: "success"; result: QuestionDistributionResult };

/** All-users breakdown — from/to are optional, omitted entirely means all-time. */
export function QuestionDistributionView({ question }: QuestionDistributionViewProps) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [state, setState] = useState<DistributionResultState | null>(null);
  const [isFetching, startFetchTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    startFetchTransition(async () => {
      try {
        const result = await getQuestionDistribution(question.id, { from: from || undefined, to: to || undefined });
        if (!cancelled) setState({ status: "success", result });
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            message: error instanceof ApiError ? error.message : "Unable to load response distribution.",
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [question.id, from, to, startFetchTransition]);

  return (
    <Stack spacing={3}>
      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
          <TextField
            label="From (optional)"
            type="date"
            size="small"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="To (optional)"
            type="date"
            size="small"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3, minHeight: 340 }}>
        {isFetching && !state && <PageLoader size="medium" />}
        {state?.status === "error" && <Alert severity="error">{state.message}</Alert>}

        {state?.status === "success" && (
          <Box sx={{ opacity: isFetching ? 0.6 : 1, transition: "opacity 0.15s ease" }}>
            {state.result.options.length === 0 ? (
              <Typography color="text.secondary" sx={{ textAlign: "center", py: 6 }}>
                No responses yet in the selected range.
              </Typography>
            ) : (
              <Stack spacing={3}>
                <Typography variant="body2" color="text.secondary">
                  {state.result.totalResponses} total response{state.result.totalResponses === 1 ? "" : "s"}
                </Typography>

                <BarChart
                  height={320}
                  series={[
                    { data: state.result.options.map((option) => option.percentage), label: "% of responses" },
                  ]}
                  xAxis={[{ data: state.result.options.map((option) => option.label), scaleType: "band" }]}
                  yAxis={[{ label: "%" }]}
                />

                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Option</TableCell>
                        <TableCell align="right">Count</TableCell>
                        <TableCell align="right">Percentage</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {state.result.options.map((option) => (
                        <TableRow key={option.optionId}>
                          <TableCell>{option.label}</TableCell>
                          <TableCell align="right">{option.count}</TableCell>
                          <TableCell align="right">{option.percentage.toFixed(1)}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Stack>
            )}
          </Box>
        )}
      </Paper>
    </Stack>
  );
}
