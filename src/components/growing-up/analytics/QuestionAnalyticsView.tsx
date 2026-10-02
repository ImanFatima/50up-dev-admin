"use client";

import { useEffect, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ApiError } from "@/lib/http/api-error";
import { getSurveyQuestion } from "@/lib/survey-questions/survey-questions-service";
import type { SurveyQuestion } from "@/types/survey-question";
import { PageLoader } from "@/components/common/PageLoader";
import { QuestionAnswersView } from "@/components/growing-up/analytics/QuestionAnswersView";
import { QuestionChartView } from "@/components/growing-up/analytics/QuestionChartView";
import { QuestionDistributionView } from "@/components/growing-up/analytics/QuestionDistributionView";

interface QuestionAnalyticsViewProps {
  questionId: string;
}

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; question: SurveyQuestion };

/**
 * Which endpoint (and chart shape) applies depends entirely on the
 * question's type — SCALE/NUMBER get a per-user line graph, MCQ an all-users
 * distribution, TEXT an all-users answer list. Calling the wrong endpoint
 * for a type is a 400 on the backend, so this gates by type up front instead.
 */
export function QuestionAnalyticsView({ questionId }: QuestionAnalyticsViewProps) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [, startFetchTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    startFetchTransition(async () => {
      try {
        const question = await getSurveyQuestion(questionId);
        if (!cancelled) setState({ status: "success", question });
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            message: error instanceof ApiError ? error.message : "Unable to load this question.",
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [questionId, startFetchTransition]);

  if (state.status === "loading") {
    return <PageLoader minHeight={320} />;
  }

  if (state.status === "error") {
    return <Alert severity="error">{state.message}</Alert>;
  }

  const { question } = state;

  return (
    <Stack spacing={3}>
      <Stack spacing={1}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {question.text}
          </Typography>
          <Chip label={question.category} size="small" variant="outlined" />
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {question.type === "SCALE" || question.type === "NUMBER"
            ? "Trend over time for a specific user."
            : question.type === "MCQ"
              ? "Response breakdown across all users."
              : "Individual answers across all users."}
        </Typography>
      </Stack>

      {(question.type === "SCALE" || question.type === "NUMBER") && <QuestionChartView question={question} />}
      {question.type === "MCQ" && <QuestionDistributionView question={question} />}
      {question.type === "TEXT" && <QuestionAnswersView question={question} />}
    </Stack>
  );
}
