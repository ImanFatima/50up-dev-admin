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
import { useDebouncedSearchInput } from "@/lib/hooks/use-debounced-search-input";
import { listCategoriesForSelection } from "@/lib/categories/categories-service";
import { ApiError, getErrorMessage } from "@/lib/http/api-error";
import {
  copyRecipe,
  createRecipe,
  deleteRecipe,
  getRecipe,
  listRecipes,
  updateRecipeDetails,
  type RecipeFormPayload,
  type ListRecipesResult,
} from "@/lib/recipes/recipes-service";
import type { Category } from "@/types/category";
import type { Recipe, RecipeDetail, RecipeListItem } from "@/types/recipe";
import { FeedbackSnackbar, type Feedback } from "@/components/common/FeedbackSnackbar";
import { PageLoader } from "@/components/common/PageLoader";
import { RecipeCard } from "@/components/recipes/RecipeCard";
import { RecipeFormDialog, type RecipeImageFailure } from "@/components/recipes/RecipeFormDialog";
import { RecipeTypeTabs, type RecipeTypeFilter } from "@/components/recipes/RecipeTypeTabs";
import { DeleteRecipeDialog } from "@/components/recipes/DeleteRecipeDialog";

const PAGE_SIZE = 10;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | ({ status: "success" } & ListRecipesResult);

type CategoriesState = { status: "loading" | "error" } | { status: "success"; categories: Category[] };

function parseTypeFilter(value: string | null): RecipeTypeFilter {
  if (value === "recipe" || value === "addon") return value;
  return "all";
}

function typeFilterToIsAddon(filter: RecipeTypeFilter): boolean | undefined {
  if (filter === "recipe") return false;
  if (filter === "addon") return true;
  return undefined;
}

export function RecipesView() {
  const { accessToken } = useAuth();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const search = searchParams.get("search") ?? "";
  const typeFilter = parseTypeFilter(searchParams.get("type"));
  const isAddon = typeFilterToIsAddon(typeFilter);

  const [listState, setListState] = useState<ListState>({ status: "loading" });
  const [isFetching, startFetchTransition] = useTransition();
  const [recipeCategoriesState, setRecipeCategoriesState] = useState<CategoriesState>({ status: "loading" });
  const [addonCategoriesState, setAddonCategoriesState] = useState<CategoriesState>({ status: "loading" });
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<RecipeDetail | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecipeListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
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

  const { searchInput, setSearchInput } = useDebouncedSearchInput(search, (value) =>
    updateParams({ search: value || undefined, page: undefined })
  );

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    startFetchTransition(async () => {
      try {
        const result = await listRecipes({ page, limit: PAGE_SIZE, search: search || undefined, isAddon });
        if (!cancelled) setListState({ status: "success", ...result });
      } catch (error) {
        if (!cancelled) {
          setListState({
            status: "error",
            message: error instanceof Error ? error.message : "Unable to load recipes.",
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken, page, search, isAddon, startFetchTransition]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    listCategoriesForSelection("RECIPE")
      .then((categories) => {
        if (!cancelled) setRecipeCategoriesState({ status: "success", categories });
      })
      .catch(() => {
        if (!cancelled) setRecipeCategoriesState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    listCategoriesForSelection("ADDON")
      .then((categories) => {
        if (!cancelled) setAddonCategoriesState({ status: "success", categories });
      })
      .catch(() => {
        if (!cancelled) setAddonCategoriesState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  async function refetch() {
    if (!accessToken) return;
    const result = await listRecipes({ page, limit: PAGE_SIZE, search: search || undefined, isAddon });
    setListState({ status: "success", ...result });
  }

  function handleTypeFilterChange(next: RecipeTypeFilter) {
    updateParams({ type: next === "all" ? undefined : next, page: undefined });
  }

  async function handleCreate(input: RecipeFormPayload): Promise<Recipe> {
    if (!accessToken) throw new Error("Not signed in.");
    const created = await createRecipe(input);
    await refetch();
    setFeedback({ message: "Recipe created.", severity: "success" });
    return created;
  }

  async function handleUpdate(id: string, input: RecipeFormPayload): Promise<Recipe> {
    if (!accessToken) throw new Error("Not signed in.");
    const updated = await updateRecipeDetails(id, input);
    await refetch();
    setFeedback({ message: "Recipe updated.", severity: "success" });
    return updated;
  }

  function handleImageChange(updatedRecipe: Recipe) {
    // The list only holds RecipeListItem rows now — merge just the changed
    // field in rather than replacing the row with the full Recipe shape.
    setListState((prev) =>
      prev.status === "success"
        ? {
            ...prev,
            recipes: prev.recipes.map((recipe) =>
              recipe.id === updatedRecipe.id ? { ...recipe, imageUrl: updatedRecipe.imageUrl } : recipe
            ),
          }
        : prev
    );
    setEditingRecipe((prev) => (prev && prev.id === updatedRecipe.id ? { ...prev, imageUrl: updatedRecipe.imageUrl } : prev));
  }

  /** The recipe is already saved and listed — say so plainly, so the admin doesn't re-create it, and explain what's missing. */
  function handleImageStepFailed(recipe: Recipe, failure: RecipeImageFailure) {
    setFeedback({
      message: `"${recipe.name}" was saved, but its image wasn't updated. ${failure.message} Edit the recipe to try the image again.`,
      severity: "warning",
      ...(failure.showConnectDriveLink && {
        actionHref: "/settings/integrations",
        actionLabel: "Go to Settings",
      }),
    });
  }

  /** The list row doesn't carry enough to populate the edit form (no chefTip/instructions/ingredients/etc.) — fetch the full detail first. */
  async function handleEditClick(item: RecipeListItem) {
    if (!accessToken) return;
    setLoadingEditId(item.id);
    try {
      const detail = await getRecipe(item.id);
      setEditingRecipe(detail);
    } catch (error) {
      setFeedback({
        message: getErrorMessage(error, "Unable to load this recipe. Please try again."),
        severity: "error",
      });
    } finally {
      setLoadingEditId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!accessToken || !deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteRecipe(deleteTarget.id);
      await refetch();
      setDeleteTarget(null);
      setFeedback({ message: "Recipe deleted.", severity: "success" });
    } catch (error) {
      setDeleteError(
        getErrorMessage(error, "Unable to delete this recipe. Please try again.")
      );
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleDuplicate(recipe: RecipeListItem) {
    if (!accessToken) return;
    setDuplicatingId(recipe.id);
    try {
      const duplicated = await copyRecipe(recipe.id);
      await refetch();
      setFeedback({ message: `"${duplicated.name}" created.`, severity: "success" });
    } catch (error) {
      if (error instanceof ApiError && error.code === "GOOGLE_DRIVE_NOT_CONNECTED") {
        setFeedback({
          message: "Connect your Google Drive to duplicate a recipe with an image.",
          severity: "error",
          actionHref: "/settings/integrations",
          actionLabel: "Go to Settings",
        });
      } else {
        setFeedback({
          message: getErrorMessage(error, "Unable to duplicate this recipe. Please try again."),
          severity: "error",
        });
      }
    } finally {
      setDuplicatingId(null);
    }
  }

  function handleCategoryCreated(category: Category) {
    const insertSorted = (categories: Category[]) =>
      [...categories, category].sort((a, b) => a.name.localeCompare(b.name));

    if (category.type === "ADDON") {
      setAddonCategoriesState((prev) => (prev.status === "success" ? { status: "success", categories: insertSorted(prev.categories) } : prev));
    } else if (category.type === "RECIPE") {
      setRecipeCategoriesState((prev) => (prev.status === "success" ? { status: "success", categories: insertSorted(prev.categories) } : prev));
    }
  }

  const recipeCategories = recipeCategoriesState.status === "success" ? recipeCategoriesState.categories : [];
  const addonCategories = addonCategoriesState.status === "success" ? addonCategoriesState.categories : [];
  const categoriesReady = recipeCategoriesState.status === "success" && addonCategoriesState.status === "success";
  const categoriesFailed = recipeCategoriesState.status === "error" || addonCategoriesState.status === "error";

  return (
    <Stack spacing={3}>
      <RecipeTypeTabs value={typeFilter} onChange={handleTypeFilterChange} />

      <Paper variant="outlined" sx={{ borderRadius: "16px", overflow: "hidden" }}>
        <Stack
          direction="row"
          sx={{ p: 3, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Recipes
          </Typography>
          <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", gap: 1.5 }}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={() => setIsCreateOpen(true)}
              disabled={!categoriesReady}
              sx={{ borderRadius: 999 }}
            >
              Add Recipe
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
          {categoriesFailed && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Unable to load recipe categories — creating or editing recipes is unavailable right now.
            </Alert>
          )}

          {listState.status === "loading" && <PageLoader size="medium" />}

          {listState.status === "error" && <Alert severity="error">{listState.message}</Alert>}

          {listState.status === "success" && listState.recipes.length === 0 && (
            <Box sx={{ py: 6, textAlign: "center" }}>
              <Typography color="text.secondary">
                {search ? `No recipes match "${search}".` : "No recipes yet."}
              </Typography>
            </Box>
          )}

          {listState.status === "success" && listState.recipes.length > 0 && (
            <Box
              sx={{
                opacity: isFetching ? 0.6 : 1,
                transition: "opacity 0.15s ease",
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(auto-fill, minmax(260px, 1fr))" },
                gap: 2.5,
              }}
            >
              {listState.recipes.map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  onEdit={handleEditClick}
                  onRequestDelete={(target) => {
                    setDeleteError(null);
                    setDeleteTarget(target);
                  }}
                  onDuplicate={handleDuplicate}
                  isDuplicating={duplicatingId === recipe.id}
                  isEditLoading={loadingEditId === recipe.id}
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

        <RecipeFormDialog
          key={isCreateOpen ? "create-open" : "create-closed"}
          open={isCreateOpen}
          title="Add Recipe"
          recipeCategories={recipeCategories}
          addonCategories={addonCategories}
          onClose={() => setIsCreateOpen(false)}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onImageChange={handleImageChange}
          onImageStepFailed={handleImageStepFailed}
          onCategoryCreated={handleCategoryCreated}
        />

        <RecipeFormDialog
          key={editingRecipe?.id ?? "edit-closed"}
          open={Boolean(editingRecipe)}
          title="Edit Recipe"
          recipeCategories={recipeCategories}
          addonCategories={addonCategories}
          initialRecipe={editingRecipe ?? undefined}
          onClose={() => setEditingRecipe(null)}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onImageChange={handleImageChange}
          onImageStepFailed={handleImageStepFailed}
          onCategoryCreated={handleCategoryCreated}
        />

        <DeleteRecipeDialog
          recipe={deleteTarget}
          isSubmitting={isDeleting}
          error={deleteError}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />

        <FeedbackSnackbar feedback={feedback} onClose={() => setFeedback(null)} />
      </Paper>
    </Stack>
  );
}
