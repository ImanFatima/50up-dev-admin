"use client";

import { useEffect, useState, type FormEvent } from "react";
import AddIcon from "@mui/icons-material/Add";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import { useAuth } from "@/lib/auth/auth-context";
import { createCategory, listCategoriesForSelection } from "@/lib/categories/categories-service";
import { ApiError } from "@/lib/http/api-error";
import type { Category } from "@/types/category";
import type { NewIngredientItemInput } from "@/lib/grocery/grocery-service";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { CategoryFormDialog } from "@/components/categories/CategoryFormDialog";
import { IngredientItemRow } from "@/components/grocery/IngredientItemRow";

interface RowState {
  key: string;
  name: string;
  categoryId: string;
}

interface AddIngredientsDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (items: NewIngredientItemInput[]) => Promise<void>;
}

function createRow(): RowState {
  return { key: crypto.randomUUID(), name: "", categoryId: "" };
}

type CategoriesState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; categories: Category[] };

/**
 * Each row becomes its own ingredient record on the backend — there's no
 * "list" grouping anymore. This just lets an admin submit several at once
 * instead of one at a time; the server fans it out into N separate records.
 */
export function AddIngredientsDialog({ open, onClose, onSubmit }: AddIngredientsDialogProps) {
  const { accessToken } = useAuth();
  const [rows, setRows] = useState<RowState[]>([createRow()]);
  const [categoriesState, setCategoriesState] = useState<CategoriesState>({ status: "loading" });
  // Which row's "+" triggered the quick-add category dialog — a single shared
  // dialog instance is reused across rows rather than one per row.
  const [addCategoryTargetKey, setAddCategoryTargetKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    listCategoriesForSelection("GROCERY")
      .then((categories) => {
        if (!cancelled) setCategoriesState({ status: "success", categories });
      })
      .catch((fetchError: unknown) => {
        if (!cancelled) {
          setCategoriesState({
            status: "error",
            message: fetchError instanceof Error ? fetchError.message : "Unable to load categories.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  function updateRow(key: string, patch: Partial<Pick<RowState, "name" | "categoryId">>) {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function removeRow(key: string) {
    setRows((prev) => prev.filter((row) => row.key !== key));
  }

  function addRow() {
    setRows((prev) => [...prev, createRow()]);
  }

  async function handleCreateCategory(name: string) {
    const created = await createCategory({ name, type: "GROCERY" });
    setCategoriesState((prev) => ({
      status: "success",
      categories: [...(prev.status === "success" ? prev.categories : []), created].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    }));
    if (addCategoryTargetKey) {
      updateRow(addCategoryTargetKey, { categoryId: created.id });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (rows.length === 0) {
      setError("Add at least one ingredient.");
      return;
    }
    if (rows.some((row) => !row.name.trim() || !row.categoryId)) {
      setError("Every ingredient needs a name and a category.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onSubmit(rows.map((row) => ({ name: row.name.trim(), categoryId: row.categoryId })));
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

  const categories = categoriesState.status === "success" ? categoriesState.categories : [];

  return (
    <Dialog open={open} onClose={isSubmitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add Ingredient(s)</DialogTitle>
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}
            {categoriesState.status === "error" && <Alert severity="warning">{categoriesState.message}</Alert>}

            <Stack spacing={1.5}>
              {rows.map((row) => (
                <IngredientItemRow
                  key={row.key}
                  name={row.name}
                  categoryId={row.categoryId}
                  categories={categories}
                  categoriesLoading={categoriesState.status === "loading"}
                  disabled={isSubmitting}
                  onNameChange={(name) => updateRow(row.key, { name })}
                  onCategoryChange={(categoryId) => updateRow(row.key, { categoryId })}
                  onAddCategory={() => setAddCategoryTargetKey(row.key)}
                  onRemove={() => removeRow(row.key)}
                />
              ))}

              <Button
                startIcon={<AddIcon />}
                onClick={addRow}
                disabled={isSubmitting}
                sx={{ alignSelf: "flex-start" }}
              >
                Add ingredient
              </Button>
            </Stack>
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

      <CategoryFormDialog
        open={addCategoryTargetKey !== null}
        title="Add Ingredient Category"
        onClose={() => setAddCategoryTargetKey(null)}
        onSubmit={handleCreateCategory}
      />
    </Dialog>
  );
}
