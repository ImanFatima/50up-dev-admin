import { apiFetch, apiFetchEnvelope } from "@/lib/http/api-client";

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

/** Why a member was offered a call. Over 280 lb and low carbs also email an URGENT alert. */
export type MemberFlagReason = "OVER_WEIGHT_LIMIT" | "LOW_CARBS" | "UNDER_WEIGHT_LIMIT_ON_LOSE";

export const FLAG_REASON_LABELS: Record<MemberFlagReason, string> = {
  OVER_WEIGHT_LIMIT: "Over 280 lb",
  LOW_CARBS: "Carbs under 130 g",
  UNDER_WEIGHT_LIMIT_ON_LOSE: "Under 125 lb on Lose",
};

export interface FlaggedMember {
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  weightLb: number;
  goalName: string;
  calories: number;
  carbsMinG: number;
  carbsMaxG: number;
  /** Highest priority first. */
  reasons: MemberFlagReason[];
  flaggedAt: string;
}

/** Counts behind the admin notice and the sidebar badge. */
export interface FlaggedSummary {
  totalCount: number;
  /** Flagged for a reason that also emails an URGENT alert (over 280 lb, carbs under 130 g). */
  urgentCount: number;
  /** When the most recently flagged urgent member became flagged; null when none. */
  latestUrgentFlaggedAt: string | null;
}

export function getFlaggedSummary(): Promise<FlaggedSummary> {
  return apiFetch<FlaggedSummary>("/admin/flagged-members/summary");
}

/** Currently flagged members, most recently flagged first (read-only). */
export async function listFlaggedMembers(page: number, limit: number): Promise<{ members: FlaggedMember[]; meta: PageMeta }> {
  const envelope = await apiFetchEnvelope<FlaggedMember[], PageMeta>(`/admin/flagged-members?page=${page}&limit=${limit}`);
  return { members: envelope.data, meta: envelope.meta };
}

export type ActivityChecklistQuestionKey =
  | "STRENGTH_MINUTES"
  | "WALKING_MINUTES"
  | "OTHER_EXERCISE_MINUTES"
  | "RECREATION_MINUTES"
  | "HIGH_INTENSITY_MINUTES"
  | "TYPICAL_DAY";

export type TypicalDay = "MOSTLY_SITTING" | "MIX" | "MOSTLY_ON_FEET";

export interface ChecklistQuestion {
  key: ActivityChecklistQuestionKey;
  text: string;
  order: number;
}

export interface TypicalDayOption {
  value: TypicalDay;
  label: string;
  /** −1, 0 or +1 level. Part of the scoring rule — read-only. */
  levelStep: number;
  order: number;
}

export interface ActivityBand {
  activityLevelId: string;
  name: string;
  /** The published multiplier — read-only. */
  multiplier: number;
  minWeeklyMinutes: number;
}

export interface ActivityChecklistSettings {
  questions: ChecklistQuestion[];
  typicalDayOptions: TypicalDayOption[];
  /** Lowest band first. */
  bands: ActivityBand[];
}

export function getActivityChecklistSettings(): Promise<ActivityChecklistSettings> {
  return apiFetch<ActivityChecklistSettings>("/admin/activity-checklist");
}

/** Rewords a question; the six questions themselves are fixed. */
export function updateChecklistQuestion(key: ActivityChecklistQuestionKey, text: string): Promise<ChecklistQuestion> {
  return apiFetch<ChecklistQuestion>(`/admin/activity-checklist/questions/${key}`, { method: "PATCH", body: { text } });
}

/** Relabels a typical-day answer; its level step cannot change. */
export function updateTypicalDayOption(value: TypicalDay, label: string): Promise<TypicalDayOption> {
  return apiFetch<TypicalDayOption>(`/admin/activity-checklist/typical-day-options/${value}`, { method: "PATCH", body: { label } });
}

/** Replaces every band at once. Applies to checklists taken from now on; past attempts keep their result. */
export function updateActivityBands(bands: Array<{ activityLevelId: string; minWeeklyMinutes: number }>): Promise<ActivityBand[]> {
  return apiFetch<ActivityBand[]>("/admin/activity-checklist/bands", { method: "PUT", body: { bands } });
}

export interface GramRange {
  min: number;
  max: number;
}

/** One completed checklist exactly as saved. */
export interface ActivityAttempt {
  id: string;
  completedAt: string;
  strengthMinutes: number;
  walkingMinutes: number;
  otherExerciseMinutes: number;
  recreationMinutes: number;
  /** HIIT, spin, running, boot camp — counts double in totalMinutes. */
  highIntensityMinutes: number;
  typicalDay: TypicalDay;
  totalMinutes: number;
  bandLevelName: string;
  activityLevelName: string;
  multiplier: number;
  weightLb: number;
  goalName: string;
  formulaVersion: string;
  calories: number;
  protein: GramRange;
  carbs: GramRange;
  fat: GramRange;
  fiber: GramRange;
  flagReasons: MemberFlagReason[];
}

/** A member's checklist history, newest first (read-only — no admin can change a member's level). */
export async function listMemberActivityAttempts(
  userId: string,
  page: number,
  limit: number
): Promise<{ attempts: ActivityAttempt[]; meta: PageMeta }> {
  const envelope = await apiFetchEnvelope<ActivityAttempt[], PageMeta>(
    `/admin/users/${userId}/activity-checklist/attempts?page=${page}&limit=${limit}`
  );
  return { attempts: envelope.data, meta: envelope.meta };
}
