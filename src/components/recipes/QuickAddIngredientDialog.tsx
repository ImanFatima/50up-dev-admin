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
import { createIngredientRecords } from "@/lib/grocery/grocery-service";
import { listIngredients } from "@/lib/ingredients/ingredients-service";
import { ApiError } from "@/lib/http/api-error";
import type { Category } from "@/types/category";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { CategoryFormDialog } from "@/components/categories/CategoryFormDialog";
import type { IngredientOption } from "@/components/recipes/IngredientAutocomplete";

interface QuickAddIngredientDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (ingredient: IngredientOption) => void;
}

const NAME_MAX_LENGTH = 150;

type CategoriesState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; categories: Category[] };

/**
 * Lets an admin add a single grocery ingredient without leaving the recipe
 * form. POST /admin/ingredient-records only confirms success (no id comes
 * back), so after creating we re-query the flat ingredient search — scoped
 * to the exact name + category — to resolve the new ingredient's id and
 * select it immediately.
 */
export function QuickAddIngredientDialog({ open, onClose, onCreated }: QuickAddIngredientDialogProps) {
  const { accessToken } = useAuth();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categoriesState, setCategoriesState] = useState<CategoriesState>({ status: "loading" });
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !accessToken) return;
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
  }, [open, accessToken]);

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
    const trimmedName = name.trim();
    if (!trimmedName || !categoryId) {
      setError("Name and category are required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await createIngredientRecords([{ name: trimmedName, categoryId }]);
      const { ingredients } = await listIngredients({ search: trimmedName, categoryId, limit: 50 });
      const created = ingredients.find((ingredient) => ingredient.name.toLowerCase() === trimmedName.toLowerCase());
      if (!created) {
        setError("Ingredient was created, but couldn't be selected automatically — search for it above instead.");
        return;
      }
      onCreated({ id: created.id, name: created.name, categoryId: created.categoryId });
      setName("");
      setCategoryId("");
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
    <Dialog open={open} onClose={isSubmitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Add Ingredient</DialogTitle>
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            {categoriesState.status === "error" && <Alert severity="warning">{categoriesState.message}</Alert>}
            <TextField
              autoFocus
              label="Ingredient name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              slotProps={{ htmlInput: { maxLength: NAME_MAX_LENGTH } }}
              disabled={isSubmitting}
              required
              fullWidth
            />
            <Stack direction="row" spacing={0.5} sx={{ width: "100%", alignItems: "flex-start" }}>
              <TextField
                select
                label="Category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                disabled={isSubmitting || categoriesState.status === "loading"}
                required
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
            {isSubmitting ? <LoadingSpinner size="small" color="inherit" /> : "Add"}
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
