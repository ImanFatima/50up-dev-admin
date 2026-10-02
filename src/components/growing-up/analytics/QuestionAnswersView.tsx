"use client";

import { useEffect, useState, useTransition } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ApiError } from "@/lib/http/api-error";
import { listQuestionAnswers } from "@/lib/survey-questions/survey-analytics-service";
import type { ListQuestionAnswersResult } from "@/lib/survey-questions/survey-analytics-service";
import type { SurveyQuestion } from "@/types/survey-question";
import { PageLoader } from "@/components/common/PageLoader";

interface QuestionAnswersViewProps {
  question: SurveyQuestion;
}

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;

type AnswersResultState = { status: "error"; message: string } | ({ status: "success" } & ListQuestionAnswersResult);

const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** All-users, newest first — from/to/search are optional filters, page resets whenever any of them change. */
export function QuestionAnswersView({ question }: QuestionAnswersViewProps) {
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [state, setState] = useState<AnswersResultState | null>(null);
  const [isFetching, startFetchTransition] = useTransition();

  useEffect(() => {
    const handle = setTimeout(() => {
      if (searchInput !== search) {
        setSearch(searchInput);
        setPage(1);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    startFetchTransition(async () => {
      try {
        const result = await listQuestionAnswers(question.id, {
          page,
          limit: PAGE_SIZE,
          from: from || undefined,
          to: to || undefined,
          search: search || undefined,
        });
        if (!cancelled) setState({ status: "success", ...result });
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            message: error instanceof ApiError ? error.message : "Unable to load answers.",
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [question.id, page, from, to, search, startFetchTransition]);

  return (
    <Stack spacing={3}>
      <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" }, flexWrap: "wrap" }}>
          <TextField
            size="small"
            placeholder="Filter by user (name or email)"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            sx={{ minWidth: 240 }}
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
          <TextField
            label="From (optional)"
            type="date"
            size="small"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="To (optional)"
            type="date"
            size="small"
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: "16px", overflow: "hidden" }}>
        {isFetching && !state && <PageLoader size="medium" />}

        {state?.status === "error" && (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">{state.message}</Alert>
          </Box>
        )}

        {state?.status === "success" && (
          <Box sx={{ opacity: isFetching ? 0.6 : 1, transition: "opacity 0.15s ease" }}>
            {state.answers.length === 0 ? (
              <Box sx={{ p: 6, textAlign: "center" }}>
                <Typography color="text.secondary">
                  {search ? `No answers match "${search}".` : "No answers yet in the selected range."}
                </Typography>
              </Box>
            ) : (
              <TableContainer sx={{ overflowX: "auto" }}>
                <Table sx={{ minWidth: 560 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Answer</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {state.answers.map((answer, index) => (
                      <TableRow key={`${answer.userId}-${answer.answerDate}-${index}`} hover>
                        <TableCell>
                          <Stack spacing={0.25}>
                            <Typography variant="body2">{answer.userName ?? answer.userEmail ?? "—"}</Typography>
                            {answer.userName && (
                              <Typography variant="caption" color="text.secondary">
                                {answer.userEmail}
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell>{dateFormatter.format(new Date(answer.answerDate))}</TableCell>
                        <TableCell sx={{ whiteSpace: "pre-wrap" }}>{answer.answerText}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {state.meta.totalPages > 1 && (
              <Stack sx={{ alignItems: "center", py: 3 }}>
                <Pagination
                  count={state.meta.totalPages}
                  page={page}
                  onChange={(_event, value) => setPage(value)}
                  color="primary"
                  shape="rounded"
                />
              </Stack>
            )}
          </Box>
        )}
      </Paper>
    </Stack>
  );
}
