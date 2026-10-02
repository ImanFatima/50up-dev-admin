export type SurveyQuestionType = "TEXT" | "MCQ" | "SCALE" | "NUMBER";

export type RepeatFrequency = "DAILY" | "WEEKLY" | "BI_WEEKLY" | "MONTHLY" | "NO_REPEAT";

export const REPEAT_FREQUENCY_LABELS: Record<RepeatFrequency, string> = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  BI_WEEKLY: "Bi-weekly",
  MONTHLY: "Monthly",
  NO_REPEAT: "No repeat",
};

export interface SurveyQuestionOption {
  id: string;
  label: string;
  order: number;
}

export interface SurveyQuestion {
  id: string;
  text: string;
  type: SurveyQuestionType;
  category: string;
  /** Display-only label (e.g. "lbs", "1-10") — not validated against the question type. */
  unit: string | null;
  repeatFrequency: RepeatFrequency;
  isLive: boolean;
  order: number;
  options: SurveyQuestionOption[];
  createdAt: string;
}
