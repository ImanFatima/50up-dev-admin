import { apiFetch, apiFetchEnvelope } from "@/lib/http/api-client";
import type {
  ChartView,
  QuestionAnswerRow,
  QuestionChartResult,
  QuestionDistributionResult,
} from "@/types/survey-analytics";

/**
 * SCALE/NUMBER questions only — per-user line graph. All four params are
 * required by the backend; a wrong question type returns 400
 * UNSUPPORTED_QUESTION_TYPE, so callers must gate on `question.type` first
 * rather than trying this against any question.
 */
export function getQuestionChart(
  questionId: string,
  params: { userId: string; view: ChartView; from: string; to: string }
): Promise<QuestionChartResult> {
  const query = new URLSearchParams({
    userId: params.userId,
    view: params.view,
    from: params.from,
    to: params.to,
  });
  return apiFetch<QuestionChartResult>(
    `/admin/survey-questions/${questionId}/responses/chart?${query.toString()}`
  );
}

/** MCQ questions only — all-users option breakdown. from/to are optional (omit for all-time). */
export function getQuestionDistribution(
  questionId: string,
  params: { from?: string; to?: string } = {}
): Promise<QuestionDistributionResult> {
  const query = new URLSearchParams();
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);

  const queryString = query.toString();
  return apiFetch<QuestionDistributionResult>(
    `/admin/survey-questions/${questionId}/responses/distribution${queryString ? `?${queryString}` : ""}`
  );
}

export interface ListQuestionAnswersParams {
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
  /** Partial, case-insensitive match against email, first name, or last name — separately, not combined. */
  search?: string;
}

export interface ListQuestionAnswersMeta {
  requestId: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface ListQuestionAnswersResult {
  answers: QuestionAnswerRow[];
  meta: ListQuestionAnswersMeta;
}

/** TEXT questions only — all-users paginated answer list, newest first. */
export async function listQuestionAnswers(
  questionId: string,
  params: ListQuestionAnswersParams = {}
): Promise<ListQuestionAnswersResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.search) query.set("search", params.search);

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<QuestionAnswerRow[], ListQuestionAnswersMeta>(
    `/admin/survey-questions/${questionId}/responses/answers${queryString ? `?${queryString}` : ""}`
  );

  return { answers: envelope.data, meta: envelope.meta };
}
