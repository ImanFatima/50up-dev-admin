"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { FeedbackSnackbar, type Feedback } from "@/components/common/FeedbackSnackbar";
import { PageLoader } from "@/components/common/PageLoader";
import { getErrorMessage } from "@/lib/http/api-error";
import {
  getActivityChecklistSettings,
  updateActivityBands,
  updateChecklistQuestion,
  updateTypicalDayOption,
  type ActivityBand,
  type ActivityChecklistSettings,
} from "@/lib/activity/activity-service";

const QUESTION_MAX_LENGTH = 300;
const LABEL_MAX_LENGTH = 100;
const MAX_WEEKLY_MINUTES = 10080;

type LoadState = { status: "loading" } | { status: "error"; message: string } | { status: "success"; settings: ActivityChecklistSettings };

function stepLabel(step: number): string {
  if (step > 0) return "Moves her up one level";
  if (step < 0) return "Moves her down one level";
  return "No change";
}

/** Mirrors the server rule so the admin sees the problem before saving; the server still checks. */
function bandsProblem(minimums: number[]): string | null {
  if (minimums.some((m) => !Number.isInteger(m) || m < 0 || m > MAX_WEEKLY_MINUTES)) {
    return `Use whole minutes between 0 and ${MAX_WEEKLY_MINUTES.toLocaleString()}.`;
  }
  if (minimums[0] !== 0) return "The first level must start at 0 minutes.";
  for (let i = 1; i < minimums.length; i += 1) {
    if (minimums[i] <= minimums[i - 1]) return "Each level must start at more minutes than the level before it.";
  }
  return null;
}

/** "60 – 269 minutes", or "390 and over" for the top band. */
function bandRangeText(bands: ActivityBand[], minimums: string[], index: number): string {
  const from = Number(minimums[index]);
  const next = minimums[index + 1];
  if (index === bands.length - 1 || next === undefined) return `${from.toLocaleString()} minutes and over`;
  const to = Number(next) - 1;
  if (index === 0) return `Under ${Number(next).toLocaleString()} minutes`;
  return `${from.toLocaleString()} – ${to.toLocaleString()} minutes`;
}

/**
 * The activity checklist's admin settings. Only wording and the minute bands are editable: the six
 * questions, the typical-day steps and the published multipliers are fixed by the scoring rule.
 */
export function ActivityChecklistSettingsView() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [questionText, setQuestionText] = useState<Record<string, string>>({});
  const [optionLabels, setOptionLabels] = useState<Record<string, string>>({});
  const [bandMinimums, setBandMinimums] = useState<string[]>([]);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function applySettings(settings: ActivityChecklistSettings) {
    setState({ status: "success", settings });
    setQuestionText(Object.fromEntries(settings.questions.map((q) => [q.key, q.text])));
    setOptionLabels(Object.fromEntries(settings.typicalDayOptions.map((o) => [o.value, o.label])));
    setBandMinimums(settings.bands.map((b) => String(b.minWeeklyMinutes)));
  }

  useEffect(() => {
    let cancelled = false;
    getActivityChecklistSettings()
      .then((settings) => {
        if (!cancelled) applySettings(settings);
      })
      .catch((error) => {
        if (!cancelled) setState({ status: "error", message: getErrorMessage(error, "Could not load the checklist settings.") });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === "loading") return <PageLoader size="medium" />;
  if (state.status === "error") return <Alert severity="error">{state.message}</Alert>;

  const { settings } = state;
  const parsedMinimums = bandMinimums.map((m) => (m.trim() === "" ? Number.NaN : Number(m)));
  const bandsError = bandsProblem(parsedMinimums);
  const bandsChanged = settings.bands.some((b, i) => String(b.minWeeklyMinutes) !== bandMinimums[i]);

  async function save(key: string, action: () => Promise<void>, success: string) {
    setSavingKey(key);
    try {
      await action();
      setFeedback({ message: success, severity: "success" });
    } catch (error) {
      setFeedback({ message: getErrorMessage(error, "Could not save."), severity: "error" });
    } finally {
      setSavingKey(null);
    }
  }

  function replaceSettings(next: Partial<ActivityChecklistSettings>) {
    setState({ status: "success", settings: { ...settings, ...next } });
  }

  return (
    <Stack spacing={3}>
      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Questions
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Members answer these six questions. You can reword them; the questions themselves and how they are scored stay
          the same.
        </Typography>
        <Stack spacing={2.5}>
          {settings.questions.map((question) => {
            const value = questionText[question.key] ?? "";
            const changed = value !== question.text;
            const invalid = value.trim().length === 0 || value.length > QUESTION_MAX_LENGTH;
            return (
              <Stack key={question.key} direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "flex-start" } }}>
                <TextField
                  fullWidth
                  size="small"
                  label={`Question ${question.order}`}
                  value={value}
                  onChange={(e) => setQuestionText((prev) => ({ ...prev, [question.key]: e.target.value }))}
                  error={invalid}
                  helperText={invalid ? `Enter 1 to ${QUESTION_MAX_LENGTH} characters.` : undefined}
                />
                <Button
                  variant="contained"
                  disabled={!changed || invalid || savingKey !== null}
                  onClick={() =>
                    save(
                      `q-${question.key}`,
                      async () => {
                        const saved = await updateChecklistQuestion(question.key, value.trim());
                        replaceSettings({ questions: settings.questions.map((q) => (q.key === saved.key ? saved : q)) });
                        setQuestionText((prev) => ({ ...prev, [saved.key]: saved.text }));
                      },
                      "Question saved."
                    )
                  }
                  sx={{ flexShrink: 0, minWidth: 96 }}
                >
                  {savingKey === `q-${question.key}` ? "Saving…" : "Save"}
                </Button>
              </Stack>
            );
          })}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Typical day answers
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          After the minutes place her in a level, her typical day can move her one level up or down. You can relabel the
          answers; what each one does is fixed.
        </Typography>
        <Stack spacing={2.5}>
          {settings.typicalDayOptions.map((option) => {
            const value = optionLabels[option.value] ?? "";
            const changed = value !== option.label;
            const invalid = value.trim().length === 0 || value.length > LABEL_MAX_LENGTH;
            return (
              <Stack key={option.value} direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "flex-start" } }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Answer"
                  value={value}
                  onChange={(e) => setOptionLabels((prev) => ({ ...prev, [option.value]: e.target.value }))}
                  error={invalid}
                  helperText={invalid ? `Enter 1 to ${LABEL_MAX_LENGTH} characters.` : stepLabel(option.levelStep)}
                />
                <Button
                  variant="contained"
                  disabled={!changed || invalid || savingKey !== null}
                  onClick={() =>
                    save(
                      `o-${option.value}`,
                      async () => {
                        const saved = await updateTypicalDayOption(option.value, value.trim());
                        replaceSettings({
                          typicalDayOptions: settings.typicalDayOptions.map((o) => (o.value === saved.value ? saved : o)),
                        });
                        setOptionLabels((prev) => ({ ...prev, [saved.value]: saved.label }));
                      },
                      "Answer saved."
                    )
                  }
                  sx={{ flexShrink: 0, minWidth: 96 }}
                >
                  {savingKey === `o-${option.value}` ? "Saving…" : "Save"}
                </Button>
              </Stack>
            );
          })}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Activity levels and minute bands
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Her five minute answers are added up (high-intensity cardio counts double); the total decides her level. The multipliers are the standard published
          values and can&apos;t be changed.
        </Typography>
        <Alert severity="info" sx={{ mb: 3 }}>
          New bands apply to checklists taken from now on. Past results stay as they were.
        </Alert>

        <Stack spacing={2}>
          {settings.bands.map((band, index) => (
            <Stack
              key={band.activityLevelId}
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { sm: "center" } }}
            >
              <Box sx={{ width: { sm: 220 }, flexShrink: 0 }}>
                <Typography sx={{ fontWeight: 600 }}>{band.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Multiplier {band.multiplier}
                </Typography>
              </Box>
              <TextField
                size="small"
                label="Starts at"
                value={bandMinimums[index] ?? ""}
                onChange={(e) =>
                  setBandMinimums((prev) => prev.map((m, i) => (i === index ? e.target.value : m)))
                }
                // The lowest level always starts at 0, so every total has a level.
                disabled={index === 0}
                sx={{ width: { xs: "100%", sm: 180 } }}
                slotProps={{
                  input: { endAdornment: <InputAdornment position="end">min / week</InputAdornment> },
                  htmlInput: { inputMode: "numeric" },
                }}
              />
              <Typography variant="body2" color="text.secondary">
                {bandsError ? "" : bandRangeText(settings.bands, bandMinimums, index)}
              </Typography>
            </Stack>
          ))}
        </Stack>

        {bandsChanged && bandsError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {bandsError}
          </Alert>
        )}

        <Stack direction="row" spacing={1.5} sx={{ mt: 3 }}>
          <Button
            variant="contained"
            disabled={!bandsChanged || Boolean(bandsError) || savingKey !== null}
            onClick={() =>
              save(
                "bands",
                async () => {
                  const saved = await updateActivityBands(
                    settings.bands.map((b, i) => ({ activityLevelId: b.activityLevelId, minWeeklyMinutes: parsedMinimums[i] }))
                  );
                  replaceSettings({ bands: saved });
                  setBandMinimums(saved.map((b) => String(b.minWeeklyMinutes)));
                },
                "Minute bands saved."
              )
            }
          >
            {savingKey === "bands" ? "Saving…" : "Save bands"}
          </Button>
          <Button
            disabled={!bandsChanged || savingKey !== null}
            onClick={() => setBandMinimums(settings.bands.map((b) => String(b.minWeeklyMinutes)))}
          >
            Reset
          </Button>
        </Stack>
      </Paper>

      <FeedbackSnackbar feedback={feedback} onClose={() => setFeedback(null)} />
    </Stack>
  );
}
