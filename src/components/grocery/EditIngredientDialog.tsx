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
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useAuth } from "@/lib/auth/auth-context";
import { createCategory, listCategoriesForSelection } from "@/lib/categories/categories-service";
import { ApiError } from "@/lib/http/api-error";
import type { Category } from "@/types/category";
import type { IngredientRecord } from "@/types/grocery";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { CategoryFormDialog } from "@/components/categories/CategoryFormDialog";

interface EditIngredientDialogProps {
  record: IngredientRecord | null;
  onClose: () => void;
  onSubmit: (id: string, patch: { name?: string; categoryId?: string }) => Promise<void>;
}

const NAME_MAX_LENGTH = 150;

type CategoriesState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; categories: Category[] };

/** A record is always exactly one ingredient now, so this edits that ingredient's name/category directly. */
export function EditIngredientDialog({ record, onClose, onSubmit }: EditIngredientDialogProps) {
  const { accessToken } = useAuth();
  const [name, setName] = useState(record?.items[0]?.name ?? "");
  const [categoryId, setCategoryId] = useState(record?.items[0]?.categoryId ?? "");
  const [categoriesState, setCategoriesState] = useState<CategoriesState>({ status: "loading" });
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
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

  async function handleCreateCategory(name: string) {
    const created = await createCategory({ name, type: "GROCERY" });
    setCategoriesState((prev) => ({
      status: "success",
      categories: [...(prev.status === "success" ? prev.categories : []), created].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    }));
    setCategoryId(created.id);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!record) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Enter an ingredient name.");
      return;
    }
    if (!categoryId) {
      setError("Choose a category.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onSubmit(record.id, { name: trimmedName, categoryId });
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
    <Dialog open={Boolean(record)} onClose={isSubmitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Edit Ingredient</DialogTitle>
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}
            {categoriesState.status === "error" && <Alert severity="warning">{categoriesState.message}</Alert>}

            <TextField
              autoFocus
              label="Ingredient name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              slotProps={{ htmlInput: { maxLength: NAME_MAX_LENGTH } }}
              disabled={isSubmitting}
              fullWidth
            />
            <Stack direction="row" spacing={0.5} sx={{ width: "100%", alignItems: "flex-start" }}>
              <TextField
                select
                label="Category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                disabled={isSubmitting || categoriesState.status === "loading"}
                sx={{ flex: 1, minWidth: 0 }}
                slotProps={{ inputLabel: { shrink: true } }}
              >
                <MenuItem value="" disabled>
                  {categoriesState.status === "loading" ? "Loading categories…" : "Select a category"}
                </MenuItem>
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.name}
                  </MenuItem>
                ))}
              </TextField>
              <Tooltip title="Add ingredient category">
                <IconButton
                  onClick={() => setIsAddCategoryOpen(true)}
                  disabled={isSubmitting}
                  aria-label="Add ingredient category"
                  sx={{ mt: 1, border: "1px solid", borderColor: "divider" }}
                >
                  <AddIcon fontSize="small" />
                </IconButton>
              </Tooltip>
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
        open={isAddCategoryOpen}
        title="Add Ingredient Category"
        onClose={() => setIsAddCategoryOpen(false)}
        onSubmit={handleCreateCategory}
      />
    </Dialog>
  );
}
