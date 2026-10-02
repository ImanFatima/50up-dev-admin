"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import CloseIcon from "@mui/icons-material/Close";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ApiError } from "@/lib/http/api-error";
import { listSurveyQuestionCategories } from "@/lib/survey-questions/survey-questions-service";
import {
  REPEAT_FREQUENCY_LABELS,
  type RepeatFrequency,
  type SurveyQuestion,
  type SurveyQuestionType,
} from "@/types/survey-question";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { SurveyQuestionOptionsField, type OptionRowState } from "@/components/growing-up/SurveyQuestionOptionsField";

/** Leftover placeholder data from pre-existing draft test questions — not a real category, filtered out client-side. */
const PLACEHOLDER_CATEGORY = "General";

interface SurveyQuestionFormDialogProps {
  open: boolean;
  title: string;
  initialQuestion?: SurveyQuestion;
  onClose: () => void;
  /** `type` is only accepted on create — the backend rejects it entirely on PATCH. */
  onCreate: (input: {
    text: string;
    type: SurveyQuestionType;
    category: string;
    unit?: string;
    repeatFrequency: RepeatFrequency;
    options?: string[];
  }) => Promise<void>;
  onUpdate: (input: {
    text: string;
    category: string;
    unit?: string;
    repeatFrequency: RepeatFrequency;
    options?: string[];
  }) => Promise<void>;
}

const TEXT_MAX_LENGTH = 500;
const CATEGORY_MAX_LENGTH = 100;
const UNIT_MAX_LENGTH = 50;
const TYPE_OPTIONS: { value: SurveyQuestionType; label: string }[] = [
  { value: "TEXT", label: "Text answer" },
  { value: "MCQ", label: "Multiple choice" },
  { value: "SCALE", label: "Scale (1-10)" },
  { value: "NUMBER", label: "Number" },
];
const REPEAT_FREQUENCY_OPTIONS = (Object.entries(REPEAT_FREQUENCY_LABELS) as [RepeatFrequency, string][]).map(
  ([value, label]) => ({ value, label })
);

function blankOptionRows(): OptionRowState[] {
  return [
    { key: crypto.randomUUID(), label: "" },
    { key: crypto.randomUUID(), label: "" },
  ];
}

/**
 * Shared form for creating and editing a survey question. `type` can only be
 * set at creation — the backend has no way to change it afterward, so it's
 * disabled once editing an existing question (delete and recreate instead).
 * Publishing (isLive) is deliberately not in here — it's its own toggle.
 */
export function SurveyQuestionFormDialog({
  open,
  title,
  initialQuestion,
  onClose,
  onCreate,
  onUpdate,
}: SurveyQuestionFormDialogProps) {
  const isEditMode = Boolean(initialQuestion);
  const [text, setText] = useState(initialQuestion?.text ?? "");
  const [type, setType] = useState<SurveyQuestionType>(initialQuestion?.type ?? "TEXT");
  const [category, setCategory] = useState(initialQuestion?.category ?? "");
  const [unit, setUnit] = useState(initialQuestion?.unit ?? "");
  const [repeatFrequency, setRepeatFrequency] = useState<RepeatFrequency>(
    initialQuestion?.repeatFrequency ?? "DAILY"
  );
  const [options, setOptions] = useState<OptionRowState[]>(
    initialQuestion?.type === "MCQ" && initialQuestion.options.length > 0
      ? initialQuestion.options.map((option) => ({ key: option.id, label: option.label }))
      : type === "MCQ"
        ? blankOptionRows()
        : []
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  type CategoriesState = { status: "loading" | "error" } | { status: "success"; categories: string[] };
  const [categoriesState, setCategoriesState] = useState<CategoriesState>({ status: "loading" });
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listSurveyQuestionCategories()
      .then((categories) => {
        if (!cancelled) setCategoriesState({ status: "success", categories });
      })
      .catch(() => {
        if (!cancelled) setCategoriesState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const categoryOptions = useMemo(() => {
    const known = categoriesState.status === "success" ? categoriesState.categories : [];
    const set = new Set(known.filter((option) => option !== PLACEHOLDER_CATEGORY));
    // Editing a question whose category isn't in the fetched list yet (e.g. it
    // was just created) — keep it selectable rather than silently dropping it.
    if (initialQuestion?.category) set.add(initialQuestion.category);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [categoriesState, initialQuestion]);

  const hasCategoryOptions = categoriesState.status === "success" && categoryOptions.length > 0;
  // Fall back to free text once we know for sure there's nothing to pick
  // from (load failed, or genuinely zero categories exist yet) — but not
  // while still loading, where the dropdown shows a disabled "Loading…" state instead.
  const showCategoryTextInput =
    isAddingCategory || categoriesState.status === "error" || (categoriesState.status === "success" && !hasCategoryOptions);

  function handleTypeChange(nextType: SurveyQuestionType) {
    setType(nextType);
    if (nextType === "MCQ") {
      setOptions((prev) => (prev.length >= 2 ? prev : blankOptionRows()));
    } else {
      setOptions([]);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedText = text.trim();
    if (!trimmedText) {
      setError("Enter the question text.");
      return;
    }

    const trimmedCategory = category.trim();
    if (!trimmedCategory) {
      setError("Enter a category.");
      return;
    }

    if (type === "MCQ") {
      if (options.some((option) => !option.label.trim())) {
        setError("Fill in every option, or remove the empty ones.");
        return;
      }
      if (options.length < 2) {
        setError("MCQ questions need at least 2 options.");
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const trimmedUnit = unit.trim();
      const sharedFields = {
        text: trimmedText,
        category: trimmedCategory,
        repeatFrequency,
        ...(trimmedUnit && { unit: trimmedUnit }),
        ...(type === "MCQ" ? { options: options.map((option) => option.label.trim()) } : {}),
      };

      if (isEditMode) {
        await onUpdate(sharedFields);
      } else {
        await onCreate({ ...sharedFields, type });
      }
      onClose();
    } catch (submitError) {
      if (submitError instanceof ApiError) {
        setError(submitError.details?.[0]?.message ?? submitError.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={(_event, reason) => {
        if (reason === "backdropClick" || isSubmitting) return;
        onClose();
      }}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
        {title}
        <IconButton onClick={onClose} disabled={isSubmitting} size="small" aria-label="Close">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              autoFocus
              label="Question text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              slotProps={{ htmlInput: { maxLength: TEXT_MAX_LENGTH } }}
              disabled={isSubmitting}
              multiline
              minRows={2}
              fullWidth
            />

            <TextField
              select
              label="Type"
              value={type}
              onChange={(event) => handleTypeChange(event.target.value as SurveyQuestionType)}
              disabled={isSubmitting || isEditMode}
              helperText={isEditMode ? "Can't be changed — delete and recreate instead." : undefined}
              fullWidth
            >
              {TYPE_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            <Stack spacing={0.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
                {showCategoryTextInput ? (
                  <TextField
                    label="Category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    slotProps={{ htmlInput: { maxLength: CATEGORY_MAX_LENGTH } }}
                    disabled={isSubmitting}
                    placeholder="e.g. Biometrics"
                    autoFocus={isAddingCategory}
                    fullWidth
                  />
                ) : (
                  <TextField
                    select
                    label="Category"
                    value={categoryOptions.includes(category) ? category : ""}
                    onChange={(event) => setCategory(event.target.value)}
                    disabled={isSubmitting || categoriesState.status === "loading"}
                    fullWidth
                    slotProps={{ inputLabel: { shrink: true } }}
                  >
                    <MenuItem value="" disabled>
                      {categoriesState.status === "loading" ? "Loading categories…" : "Select a category"}
                    </MenuItem>
                    {categoryOptions.map((option) => (
                      <MenuItem key={option} value={option}>
                        {option}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
                {(!showCategoryTextInput || hasCategoryOptions) && (
                  <Button
                    variant="outlined"
                    color="inherit"
                    disabled={isSubmitting}
                    onClick={() => {
                      setCategory("");
                      setIsAddingCategory(!showCategoryTextInput);
                    }}
                    sx={{ flexShrink: 0, whiteSpace: "nowrap" }}
                  >
                    {showCategoryTextInput ? "Choose existing" : "Add New"}
                  </Button>
                )}
              </Stack>
              {categoriesState.status === "error" && (
                <Typography variant="caption" color="text.secondary">
                  Couldn&apos;t load existing categories — type a new one.
                </Typography>
              )}
            </Stack>

            <TextField
              label="Unit (optional)"
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              slotProps={{ htmlInput: { maxLength: UNIT_MAX_LENGTH } }}
              disabled={isSubmitting}
              placeholder="e.g. lbs, 1-10"
              fullWidth
            />

            <TextField
              select
              label="Repeat frequency"
              value={repeatFrequency}
              onChange={(event) => setRepeatFrequency(event.target.value as RepeatFrequency)}
              disabled={isSubmitting}
              helperText={
                isEditMode
                  ? "Changing this restarts the question's recurrence cycle starting today."
                  : "How often this question recurs once published — recurrence is anchored to the day it first goes live."
              }
              fullWidth
            >
              {REPEAT_FREQUENCY_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            {type === "MCQ" && (
              <>
                <Divider />
                <SurveyQuestionOptionsField options={options} disabled={isSubmitting} onChange={setOptions} />
              </>
            )}

            {isEditMode && (
              <Typography variant="caption" color="text.secondary">
                Publishing this question to the survey is controlled separately from the list.
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" color="primary" disabled={isSubmitting}>
            {isSubmitting ? <LoadingSpinner size="small" color="inherit" /> : "Save"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
