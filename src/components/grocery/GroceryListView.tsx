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
import { listCategoriesForSelection } from "@/lib/categories/categories-service";
import {
  createIngredientRecords,
  deleteIngredientRecord,
  listIngredientRecords,
  updateIngredientRecord,
  type NewIngredientItemInput,
  type ListIngredientRecordsResult,
} from "@/lib/grocery/grocery-service";
import { ApiError } from "@/lib/http/api-error";
import type { Category } from "@/types/category";
import type { IngredientRecord } from "@/types/grocery";
import { FeedbackSnackbar, type Feedback } from "@/components/common/FeedbackSnackbar";
import { PageLoader } from "@/components/common/PageLoader";
import { IngredientRecordCard } from "@/components/grocery/IngredientRecordCard";
import { AddIngredientsDialog } from "@/components/grocery/AddIngredientsDialog";
import { EditIngredientDialog } from "@/components/grocery/EditIngredientDialog";
import { DeleteRecordDialog } from "@/components/grocery/DeleteRecordDialog";

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 400;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | ({ status: "success" } & ListIngredientRecordsResult);

type CategoriesState = { status: "loading" | "error" } | { status: "success"; categories: Category[] };

export function GroceryListView() {
  const { accessToken } = useAuth();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const search = searchParams.get("search") ?? "";

  const [searchInput, setSearchInput] = useState(search);
  const [listState, setListState] = useState<ListState>({ status: "loading" });
  const [categoriesState, setCategoriesState] = useState<CategoriesState>({ status: "loading" });
  const [isFetching, startFetchTransition] = useTransition();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<IngredientRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IngredientRecord | null>(null);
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
        const result = await listIngredientRecords({ page, limit: PAGE_SIZE, search: search || undefined });
        if (!cancelled) setListState({ status: "success", ...result });
      } catch (error) {
        if (!cancelled) {
          setListState({
            status: "error",
            message: error instanceof Error ? error.message : "Unable to load grocery lists.",
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken, page, search, startFetchTransition]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    listCategoriesForSelection("GROCERY")
      .then((categories) => {
        if (!cancelled) setCategoriesState({ status: "success", categories });
      })
      .catch(() => {
        if (!cancelled) setCategoriesState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  async function refetch() {
    if (!accessToken) return;
    const result = await listIngredientRecords({ page, limit: PAGE_SIZE, search: search || undefined });
    setListState({ status: "success", ...result });
  }

  async function handleCreate(items: NewIngredientItemInput[]) {
    if (!accessToken) throw new Error("Not signed in.");
    const result = await createIngredientRecords(items);
    await refetch();
    setFeedback({ message: result.message, severity: "success" });
  }

  async function handleUpdate(id: string, patch: { name?: string; categoryId?: string }) {
    if (!accessToken) throw new Error("Not signed in.");
    await updateIngredientRecord(id, patch);
    await refetch();
    setFeedback({ message: "Ingredient updated.", severity: "success" });
  }

  async function handleConfirmDelete() {
    if (!accessToken || !deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const result = await deleteIngredientRecord(deleteTarget.id);
      await refetch();
      setDeleteTarget(null);
      setFeedback({ message: result.message, severity: "success" });
    } catch (error) {
      setDeleteError(
        error instanceof ApiError ? error.message : "Unable to delete this ingredient. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const categoryNameById = new Map(
    categoriesState.status === "success" ? categoriesState.categories.map((category) => [category.id, category.name]) : []
  );

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", overflow: "hidden" }}>
      <Stack
        direction="row"
        sx={{ p: 3, justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 2 }}
      >
        <Stack spacing={0.5}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Ingredients
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage the ingredients used across recipes.
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", gap: 1.5 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={() => setIsCreateOpen(true)}
            sx={{ borderRadius: 999 }}
          >
            Add Ingredient(s)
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

        {listState.status === "success" && listState.records.length === 0 && (
          <Box sx={{ py: 6, textAlign: "center" }}>
            <Typography color="text.secondary">
              {search ? `No ingredients match "${search}".` : "No ingredients yet."}
            </Typography>
          </Box>
        )}

        {listState.status === "success" && listState.records.length > 0 && (
          <Box
            sx={{
              opacity: isFetching ? 0.6 : 1,
              transition: "opacity 0.15s ease",
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(auto-fill, minmax(320px, 1fr))" },
              gap: 2.5,
            }}
          >
            {listState.records.map((record) => (
              <IngredientRecordCard
                key={record.id}
                record={record}
                categoryLabel={categoryNameById.get(record.items[0]?.categoryId ?? "")}
                onEdit={setEditingRecord}
                onRequestDelete={(target) => {
                  setDeleteError(null);
                  setDeleteTarget(target);
                }}
              />
            ))}
          </Box>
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

      <AddIngredientsDialog
        key={isCreateOpen ? "create-open" : "create-closed"}
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />

      <EditIngredientDialog
        key={editingRecord?.id ?? "edit-closed"}
        record={editingRecord}
        onClose={() => setEditingRecord(null)}
        onSubmit={handleUpdate}
      />

      <DeleteRecordDialog
        record={deleteTarget}
        isSubmitting={isDeleting}
        error={deleteError}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <FeedbackSnackbar feedback={feedback} onClose={() => setFeedback(null)} />
    </Paper>
  );
}
