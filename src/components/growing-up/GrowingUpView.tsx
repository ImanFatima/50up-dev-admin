"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import AddIcon from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useAuth } from "@/lib/auth/auth-context";
import {
  createSurveyQuestion,
  deleteSurveyQuestion,
  listSurveyQuestions,
  setSurveyQuestionLive,
  updateSurveyQuestion,
  type ListSurveyQuestionsResult,
} from "@/lib/survey-questions/survey-questions-service";
import { ApiError } from "@/lib/http/api-error";
import type { RepeatFrequency, SurveyQuestion, SurveyQuestionType } from "@/types/survey-question";
import { FeedbackSnackbar, type Feedback } from "@/components/common/FeedbackSnackbar";
import { PageLoader } from "@/components/common/PageLoader";
import { SurveyQuestionRow } from "@/components/growing-up/SurveyQuestionRow";
import { SurveyQuestionFormDialog } from "@/components/growing-up/SurveyQuestionFormDialog";
import { DeleteSurveyQuestionDialog } from "@/components/growing-up/DeleteSurveyQuestionDialog";

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 400;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | ({ status: "success" } & ListSurveyQuestionsResult);

export function GrowingUpView() {
  const { accessToken } = useAuth();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const search = searchParams.get("search") ?? "";

  const [searchInput, setSearchInput] = useState(search);
  const [listState, setListState] = useState<ListState>({ status: "loading" });
  const [isFetching, startFetchTransition] = useTransition();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<SurveyQuestion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SurveyQuestion | null>(null);
  const [busyQuestionId, setBusyQuestionId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function updateParams(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const queryString = next.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }

  useEffect(() => {
    const handle = setTimeout(() => {
      if (searchInput !== search) {
        updateParams({ search: searchInput || undefined, page: undefined });
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    startFetchTransition(async () => {
      try {
        const result = await listSurveyQuestions({ page, limit: PAGE_SIZE, search: search || undefined });
        if (!cancelled) setListState({ status: "success", ...result });
      } catch (error) {
        if (!cancelled) {
          setListState({
            status: "error",
            message: error instanceof Error ? error.message : "Unable to load survey questions.",
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken, page, search, startFetchTransition]);

  async function refetch() {
    if (!accessToken) return;
    const result = await listSurveyQuestions({ page, limit: PAGE_SIZE, search: search || undefined });
    setListState({ status: "success", ...result });
  }

  async function handleCreate(input: {
    text: string;
    type: SurveyQuestionType;
    category: string;
    unit?: string;
    repeatFrequency: RepeatFrequency;
    options?: string[];
  }) {
    if (!accessToken) throw new Error("Not signed in.");
    await createSurveyQuestion(input);
    await refetch();
    setFeedback({ message: "Question created.", severity: "success" });
  }

  async function handleUpdate(input: {
    text: string;
    category: string;
    unit?: string;
    repeatFrequency: RepeatFrequency;
    options?: string[];
  }) {
    if (!accessToken || !editingQuestion) throw new Error("Not signed in.");
    await updateSurveyQuestion(editingQuestion.id, input);
    await refetch();
    setFeedback({ message: "Question updated.", severity: "success" });
  }

  async function handleSetLive(question: SurveyQuestion, isLive: boolean) {
    if (!accessToken) return;
    setBusyQuestionId(question.id);
    try {
      await setSurveyQuestionLive(question.id, isLive);
      await refetch();
      setFeedback({
        message: isLive ? "Question published to the survey." : "Question hidden from the survey.",
        severity: "success",
      });
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Unable to update the question.",
        severity: "error",
      });
    } finally {
      setBusyQuestionId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!accessToken || !deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    setBusyQuestionId(deleteTarget.id);
    try {
      const result = await deleteSurveyQuestion(deleteTarget.id);
      await refetch();
      setDeleteTarget(null);
      setFeedback({ message: result.message, severity: "success" });
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        await refetch();
        setDeleteTarget(null);
        setFeedback({ message: "This question was already deleted.", severity: "info" });
      } else if (error instanceof ApiError) {
        setDeleteError(error.message);
      } else {
        setDeleteError("Unable to delete this question. Please try again.");
      }
    } finally {
      setIsDeleting(false);
      setBusyQuestionId(null);
    }
  }

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", overflow: "hidden" }}>
      <Stack
        direction="row"
        sx={{ p: 3, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}
      >
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Survey Questions
        </Typography>
        <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", gap: 1.5 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={() => setIsCreateOpen(true)}
            sx={{ borderRadius: 999 }}
          >
            Add Questions
          </Button>
          <TextField
            size="small"
            placeholder="Search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            sx={{ width: { xs: "100%", sm: 220 }, "& .MuiOutlinedInput-root": { borderRadius: 999 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Stack>
      </Stack>

      <Box sx={{ px: 3, pb: 3 }}>
        {listState.status === "loading" && <PageLoader size="medium" />}

        {listState.status === "error" && <Alert severity="error">{listState.message}</Alert>}

        {listState.status === "success" && listState.questions.length === 0 && (
          <Box sx={{ py: 6, textAlign: "center" }}>
            <Typography color="text.secondary">
              {search ? `No questions match "${search}".` : "No survey questions yet."}
            </Typography>
          </Box>
        )}

        {listState.status === "success" && listState.questions.length > 0 && (
          <Stack spacing={1.5} sx={{ opacity: isFetching ? 0.6 : 1, transition: "opacity 0.15s ease" }}>
            {listState.questions.map((question) => (
              <SurveyQuestionRow
                key={question.id}
                question={question}
                isBusy={busyQuestionId === question.id}
                onEdit={setEditingQuestion}
                onSetLive={handleSetLive}
                onRequestDelete={(target) => {
                  setDeleteError(null);
                  setDeleteTarget(target);
                }}
              />
            ))}
          </Stack>
        )}

        {listState.status === "success" && listState.meta.totalPages > 1 && (
          <Stack sx={{ alignItems: "center", pt: 3 }}>
            <Pagination
              count={listState.meta.totalPages}
              page={page}
              onChange={(_event, value) => updateParams({ page: String(value) })}
              color="primary"
              shape="rounded"
            />
          </Stack>
        )}
      </Box>

      <SurveyQuestionFormDialog
        key={isCreateOpen ? "create-open" : "create-closed"}
        open={isCreateOpen}
        title="Add Question"
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <SurveyQuestionFormDialog
        key={editingQuestion?.id ?? "edit-closed"}
        open={Boolean(editingQuestion)}
        title="Edit Question"
        initialQuestion={editingQuestion ?? undefined}
        onClose={() => setEditingQuestion(null)}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <DeleteSurveyQuestionDialog
        question={deleteTarget}
        isSubmitting={isDeleting}
        error={deleteError}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <FeedbackSnackbar feedback={feedback} onClose={() => setFeedback(null)} />
    </Paper>
  );
}
