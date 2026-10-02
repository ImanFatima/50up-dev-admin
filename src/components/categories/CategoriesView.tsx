"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import AddIcon from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import ShoppingBasketOutlinedIcon from "@mui/icons-material/ShoppingBasketOutlined";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useAuth } from "@/lib/auth/auth-context";
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
  type ListCategoriesResult,
} from "@/lib/categories/categories-service";
import { ApiError } from "@/lib/http/api-error";
import type { Category, CategoryType } from "@/types/category";
import { FeedbackSnackbar, type Feedback } from "@/components/common/FeedbackSnackbar";
import { StatCard } from "@/components/common/StatCard";
import { PageLoader } from "@/components/common/PageLoader";
import { CategoryTypeTabs } from "@/components/categories/CategoryTypeTabs";
import { CategoriesTable } from "@/components/categories/CategoriesTable";
import { CategoryFormDialog } from "@/components/categories/CategoryFormDialog";
import { DeleteCategoryDialog } from "@/components/categories/DeleteCategoryDialog";

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 400;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | ({ status: "success" } & ListCategoriesResult);

function parseType(value: string | null): CategoryType {
  if (value === "GROCERY") return "GROCERY";
  if (value === "ADDON") return "ADDON";
  return "RECIPE";
}

function categoryTypeLabel(type: CategoryType): string {
  if (type === "GROCERY") return "Grocery";
  if (type === "ADDON") return "Add-on";
  return "Recipe";
}

export function CategoriesView() {
  const { accessToken } = useAuth();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const type = parseType(searchParams.get("type"));
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const search = searchParams.get("search") ?? "";

  const [searchInput, setSearchInput] = useState(search);
  const [listState, setListState] = useState<ListState>({ status: "loading" });
  const [isFetching, startFetchTransition] = useTransition();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [busyCategoryId, setBusyCategoryId] = useState<string | null>(null);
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
        const result = await listCategories({
          type,
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
        });
        if (!cancelled) setListState({ status: "success", ...result });
      } catch (error) {
        if (!cancelled) {
          setListState({
            status: "error",
            message: error instanceof Error ? error.message : "Unable to load categories.",
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken, type, page, search, startFetchTransition]);

  async function refetch() {
    if (!accessToken) return;
    const result = await listCategories({ type, page, limit: PAGE_SIZE, search: search || undefined });
    setListState({ status: "success", ...result });
  }

  function handleTypeChange(nextType: CategoryType) {
    updateParams({ type: nextType, page: undefined });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !accessToken) return;
    setIsDeleting(true);
    setDeleteError(null);
    setBusyCategoryId(deleteTarget.id);
    try {
      const result = await deleteCategory(deleteTarget.id);
      await refetch();
      setDeleteTarget(null);
      setFeedback({ message: result.message, severity: "success" });
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        // Already gone (e.g. another admin deleted it) — treat as done, not a failure.
        await refetch();
        setDeleteTarget(null);
        setFeedback({ message: "This category was already deleted.", severity: "info" });
      } else if (error instanceof ApiError) {
        setDeleteError(error.message);
      } else {
        setDeleteError("Unable to delete this category. Please try again.");
      }
    } finally {
      setIsDeleting(false);
      setBusyCategoryId(null);
    }
  }

  async function handleCreate(name: string) {
    if (!accessToken) throw new Error("Not signed in.");
    await createCategory({ name, type });
    await refetch();
    setFeedback({ message: "Category created.", severity: "success" });
  }

  async function handleRename(name: string) {
    if (!accessToken || !editingCategory) throw new Error("Not signed in.");
    await updateCategory(editingCategory.id, { name });
    await refetch();
    setFeedback({ message: "Category updated.", severity: "success" });
  }

  const counts = listState.status === "success" ? listState.meta.counts : null;

  return (
    <Stack spacing={3}>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 2 }}>
        <StatCard label="Recipe Categories" icon={MenuBookOutlinedIcon} value={counts?.recipe ?? null} />
        <StatCard label="Grocery Categories" icon={ShoppingBasketOutlinedIcon} value={counts?.grocery ?? null} />
        <StatCard label="Add-on Categories" icon={AddCircleOutlineIcon} value={counts?.addon ?? null} />
      </Stack>

      <CategoryTypeTabs value={type} onChange={handleTypeChange} />

      <Paper variant="outlined" sx={{ borderRadius: "16px", overflow: "hidden" }}>
        <Stack
          direction="row"
          sx={{ p: 3, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Category Management
          </Typography>
          <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", gap: 1.5 }}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={() => setIsCreateOpen(true)}
              sx={{ borderRadius: 999 }}
            >
              Add Category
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

        {listState.status === "loading" && <PageLoader size="medium" />}

        {listState.status === "error" && (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">{listState.message}</Alert>
          </Box>
        )}

        {listState.status === "success" && listState.categories.length === 0 && (
          <Box sx={{ p: 6, textAlign: "center" }}>
            <Typography color="text.secondary">
              {search ? `No categories match "${search}".` : "No categories yet."}
            </Typography>
          </Box>
        )}

        {listState.status === "success" && listState.categories.length > 0 && (
          <Box sx={{ opacity: isFetching ? 0.6 : 1, transition: "opacity 0.15s ease" }}>
            <CategoriesTable
              categories={listState.categories}
              startIndex={(listState.meta.page - 1) * listState.meta.limit}
              busyCategoryId={busyCategoryId}
              onEdit={setEditingCategory}
              onRequestDelete={(category) => {
                setDeleteError(null);
                setDeleteTarget(category);
              }}
            />
          </Box>
        )}

        {listState.status === "success" && listState.meta.totalPages > 1 && (
          <Stack sx={{ alignItems: "center", py: 3 }}>
            <Pagination
              count={listState.meta.totalPages}
              page={page}
              onChange={(_event, value) => updateParams({ page: String(value) })}
              color="primary"
              shape="rounded"
            />
          </Stack>
        )}
      </Paper>

      <CategoryFormDialog
        key={isCreateOpen ? "create-open" : "create-closed"}
        open={isCreateOpen}
        title={`Add ${categoryTypeLabel(type)} Category`}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />

      <CategoryFormDialog
        key={editingCategory?.id ?? "edit-closed"}
        open={Boolean(editingCategory)}
        title="Rename Category"
        initialName={editingCategory?.name}
        onClose={() => setEditingCategory(null)}
        onSubmit={handleRename}
      />

      <DeleteCategoryDialog
        category={deleteTarget}
        isSubmitting={isDeleting}
        error={deleteError}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <FeedbackSnackbar feedback={feedback} onClose={() => setFeedback(null)} />
    </Stack>
  );
}
