import { apiFetch, apiFetchEnvelope } from "@/lib/http/api-client";
import type { RepeatFrequency, SurveyQuestion, SurveyQuestionType } from "@/types/survey-question";

export interface ListSurveyQuestionsParams {
  page?: number;
  limit?: number;
  search?: string;
  isLive?: boolean;
}

export interface SurveyQuestionsListMeta {
  requestId: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface ListSurveyQuestionsResult {
  questions: SurveyQuestion[];
  meta: SurveyQuestionsListMeta;
}

export async function listSurveyQuestions(
  params: ListSurveyQuestionsParams = {}
): Promise<ListSurveyQuestionsResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  if (params.isLive !== undefined) query.set("isLive", String(params.isLive));

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<SurveyQuestion[], SurveyQuestionsListMeta>(
    `/admin/survey-questions${queryString ? `?${queryString}` : ""}`
  );

  // Most recently created (or re-created via edit) first — the admin list is
  // about finding what changed recently, independent of the `order` field
  // (which governs end-user survey sequencing, not this list).
  const questions = [...envelope.data].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return { questions, meta: envelope.meta };
}

export function getSurveyQuestion(id: string): Promise<SurveyQuestion> {
  return apiFetch<SurveyQuestion>(`/admin/survey-questions/${id}`);
}

/**
 * `options` must be omitted entirely for TEXT/SCALE/NUMBER questions
 * (sending any — even an empty array — is a 400) and requires at least 2
 * entries for MCQ. `order` is intentionally not a caller-supplied field here
 * — the admin form no longer exposes manual ordering, so it's left for the
 * backend's own default.
 */
export function createSurveyQuestion(input: {
  text: string;
  type: SurveyQuestionType;
  category: string;
  unit?: string;
  repeatFrequency: RepeatFrequency;
  options?: string[];
}): Promise<SurveyQuestion> {
  return apiFetch<SurveyQuestion>("/admin/survey-questions", {
    method: "POST",
    body: input,
  });
}

/**
 * `type` can't be changed via this endpoint — omit it entirely. Sending
 * `options` fully replaces the existing list, and is only valid when the
 * question is MCQ. Changing `repeatFrequency` on an already-live question
 * restarts its recurrence cycle from the day of the change.
 */
export function updateSurveyQuestion(
  id: string,
  patch: {
    text?: string;
    category?: string;
    unit?: string;
    repeatFrequency?: RepeatFrequency;
    options?: string[];
  }
): Promise<SurveyQuestion> {
  return apiFetch<SurveyQuestion>(`/admin/survey-questions/${id}`, {
    method: "PATCH",
    body: patch,
  });
}

/** The single control for showing/hiding a question on the end-user daily survey. */
export function setSurveyQuestionLive(id: string, isLive: boolean): Promise<SurveyQuestion> {
  return apiFetch<SurveyQuestion>(`/admin/survey-questions/${id}/publish`, {
    method: "PATCH",
    body: { isLive },
  });
}

export function deleteSurveyQuestion(id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/admin/survey-questions/${id}`, {
    method: "DELETE",
  });
}

/** Every distinct category string currently used across questions — categories aren't a fixed enum on the backend. */
export function listSurveyQuestionCategories(): Promise<string[]> {
  return apiFetch<string[]>("/admin/survey-questions/categories");
}
