export type ChartView = "DAY" | "WEEK" | "MONTH";

export interface ChartPoint {
  periodStart: string;
  /** null means no data for this bucket — never treat as 0, and never interpolate; render as a gap. */
  value: number | null;
}

export interface QuestionChartResult {
  questionId: string;
  text: string;
  type: "SCALE" | "NUMBER";
  unit: string | null;
  points: ChartPoint[];
}

export interface QuestionDistributionOption {
  optionId: string;
  label: string;
  count: number;
  percentage: number;
}

export interface QuestionDistributionResult {
  questionId: string;
  text: string;
  totalResponses: number;
  options: QuestionDistributionOption[];
}

export interface QuestionAnswerRow {
  userId: string;
  userEmail: string;
  /** Null until the user completes onboarding — falls back to userEmail wherever this is displayed. */
  userName: string | null;
  answerDate: string;
  answerText: string;
}
