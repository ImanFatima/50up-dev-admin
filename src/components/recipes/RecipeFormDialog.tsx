"use client";

import { useState, type FormEvent } from "react";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import NextLink from "next/link";
import { createCategory } from "@/lib/categories/categories-service";
import { ApiError } from "@/lib/http/api-error";
import { deleteRecipeImage, uploadRecipeImage, type RecipeFormPayload } from "@/lib/recipes/recipes-service";
import type { CategorySummary, Recipe, RecipeDetail, RecipeIngredientLineDetail } from "@/types/recipe";
import type { Category } from "@/types/category";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { CategoryFormDialog } from "@/components/categories/CategoryFormDialog";
import { ChipListField } from "@/components/recipes/ChipListField";
import {
  RecipeIngredientLineRow,
  type IngredientRowErrors,
  type IngredientRowState,
} from "@/components/recipes/RecipeIngredientLineRow";
import { RecipeImageUpload, type PendingImageAction } from "@/components/recipes/RecipeImageUpload";

interface RecipeFormDialogProps {
  open: boolean;
  title: string;
  recipeCategories: Category[];
  addonCategories: Category[];
  initialRecipe?: RecipeDetail;
  onClose: () => void;
  onCreate: (input: RecipeFormPayload) => Promise<Recipe>;
  onUpdate: (id: string, input: RecipeFormPayload) => Promise<Recipe>;
  /** Fired when the image widget uploads/removes an image, so the card grid behind this dialog can reflect it without waiting for the dialog to close. */
  onImageChange?: (recipe: Recipe) => void;
  /** Fired when the quick-add category action creates a category, so the list behind this dialog stays in sync for the next time it opens. */
  onCategoryCreated?: (category: Category) => void;
}

const NAME_MAX_LENGTH = 150;
const DESCRIPTION_MAX_LENGTH = 2000;
const SERVING_SIZE_MAX_LENGTH = 100;
const CHEF_TIP_MAX_LENGTH = 2000;
const COACH_INSIGHT_MAX_LENGTH = 2000;
const INSTRUCTIONS_MAX_LENGTH = 5000;
const STORAGE_INFO_MAX_LENGTH = 2000;
const STORAGE_CATEGORY_OPTIONS = ["Storage", "Freezing", "Reheating"] as const;
const REQUIRED_FIELD_MESSAGE = "This field is required.";
const SERVING_COUNT_OPTIONS = Array.from({ length: 30 }, (_, index) => index + 1);

interface FieldErrors {
  name?: string;
  categoryIds?: string;
  servingCount?: string;
  ingredients?: string;
  rows?: Record<string, IngredientRowErrors>;
}

function createRow(line?: RecipeIngredientLineDetail): IngredientRowState {
  return {
    key: crypto.randomUUID(),
    // The detail response doesn't carry the ingredient's own categoryId, only
    // its resolved name — the autocomplete falls back to showing the plain
    // name (no category suffix) until the admin searches to change it.
    ingredient: line ? { id: line.ingredientId, name: line.ingredientName, categoryId: "" } : null,
    quantity: line ? String(line.quantity) : "",
    unit: line?.unit ?? "",
    kcal: line ? String(line.kcal) : "",
    protein: line ? String(line.protein) : "",
    carbs: line ? String(line.carbs) : "",
    fat: line ? String(line.fat) : "",
    fiber: line ? String(line.fiber) : "",
  };
}

function sumField(rows: IngredientRowState[], key: keyof Pick<IngredientRowState, "kcal" | "protein" | "carbs" | "fat" | "fiber">) {
  const total = rows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0);
  // Rounds away floating-point sum artifacts (e.g. 34.199999999999996) for display.
  return Math.round(total * 10) / 10;
}

/** Narrow, user-facing text for the image step's failure modes — the recipe itself may already be saved by the time this happens. */
function imageStepErrorMessage(error: unknown): { message: string; showConnectDriveLink: boolean } {
  if (error instanceof ApiError) {
    if (error.code === "GOOGLE_DRIVE_NOT_CONNECTED") {
      return { message: "Connect your Google Drive before uploading a recipe image.", showConnectDriveLink: true };
    }
    if (error.code === "UNSUPPORTED_FILE_TYPE") {
      return { message: "Only JPEG, PNG, and WebP images are allowed.", showConnectDriveLink: false };
    }
    return { message: error.message, showConnectDriveLink: false };
  }
  return { message: "Something went wrong. Please try again.", showConnectDriveLink: false };
}

export function RecipeFormDialog({
  open,
  title,
  recipeCategories,
  addonCategories,
  initialRecipe,
  onClose,
  onCreate,
  onUpdate,
  onImageChange,
  onCategoryCreated,
}: RecipeFormDialogProps) {
  const [name, setName] = useState(initialRecipe?.name ?? "");
  const [isAddon, setIsAddon] = useState(initialRecipe?.isAddon ?? false);
  // Order-sensitive — the first entry is the "primary" category used for Drive
  // image folder resolution, so this must stay an ordered array (never a Set).
  const [selectedCategories, setSelectedCategories] = useState<CategorySummary[]>(initialRecipe?.categories ?? []);
  const [servingCount, setServingCount] = useState<number | "">(initialRecipe?.servingCount ?? "");
  const [servingSize, setServingSize] = useState(initialRecipe?.servingSize ?? "");
  // Quick-add categories are merged in locally so the newly created option is
  // selectable immediately even if the parent hasn't re-rendered this dialog
  // with an updated `recipeCategories`/`addonCategories` prop yet.
  const [quickAddedCategories, setQuickAddedCategories] = useState<Category[]>([]);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const baseCategoryOptions = isAddon ? addonCategories : recipeCategories;
  const categoryOptions = [
    ...baseCategoryOptions,
    ...quickAddedCategories.filter(
      (category) =>
        category.type === (isAddon ? "ADDON" : "RECIPE") &&
        !baseCategoryOptions.some((existing) => existing.id === category.id)
    ),
  ];
  const [description, setDescription] = useState(initialRecipe?.description ?? "");
  const [chefTip, setChefTip] = useState(initialRecipe?.chefTip ?? "");
  const [coachInsight, setCoachInsight] = useState(initialRecipe?.coachInsight ?? "");
  const [instructions, setInstructions] = useState(initialRecipe?.instructions ?? "");
  const [storageInfo, setStorageInfo] = useState(initialRecipe?.storageInfo ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(initialRecipe?.imageUrl ?? null);
  const [pendingImageAction, setPendingImageAction] = useState<PendingImageAction>({ type: "none" });
  // Set once the recipe has actually been created on the backend (either it
  // already existed, or the first Save in this session created it). Once
  // set, a retry after a partial failure (recipe saved, image step failed)
  // correctly updates that same recipe instead of creating a duplicate.
  const [createdRecipeId, setCreatedRecipeId] = useState<string | null>(initialRecipe?.id ?? null);
  const [rows, setRows] = useState<IngredientRowState[]>(
    initialRecipe && initialRecipe.ingredients.length > 0 ? initialRecipe.ingredients.map(createRow) : [createRow()]
  );
  const [error, setError] = useState<{ message: string; showConnectDriveLink: boolean } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function clearFieldError(field: keyof Omit<FieldErrors, "rows">) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {};

    if (!name.trim()) errors.name = REQUIRED_FIELD_MESSAGE;
    if (selectedCategories.length === 0) errors.categoryIds = "Select at least one category.";
    if (!servingCount) errors.servingCount = REQUIRED_FIELD_MESSAGE;

    if (rows.length === 0) {
      errors.ingredients = "Add at least one ingredient.";
    } else {
      const rowErrors: Record<string, IngredientRowErrors> = {};
      for (const row of rows) {
        const rowError: IngredientRowErrors = {};
        if (!row.ingredient) rowError.ingredient = REQUIRED_FIELD_MESSAGE;
        if (row.quantity.trim() === "") rowError.quantity = REQUIRED_FIELD_MESSAGE;
        if (row.unit.trim() === "") rowError.unit = REQUIRED_FIELD_MESSAGE;
        if (Object.keys(rowError).length > 0) rowErrors[row.key] = rowError;
      }
      if (Object.keys(rowErrors).length > 0) {
        errors.rows = rowErrors;
        errors.ingredients = "Fix the highlighted ingredient line(s) below.";
      }
    }

    return errors;
  }

  function updateRow(key: string, patch: Partial<IngredientRowState>) {
    setFieldErrors((prev) => {
      if (!prev.rows?.[key]) return prev;
      const nextRows = { ...prev.rows };
      delete nextRows[key];
      return { ...prev, rows: nextRows, ingredients: Object.keys(nextRows).length > 0 ? prev.ingredients : undefined };
    });
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function removeRow(key: string) {
    setRows((prev) => prev.filter((row) => row.key !== key));
  }

  function addRow() {
    setRows((prev) => [...prev, createRow()]);
    clearFieldError("ingredients");
  }

  async function handleCreateCategory(name: string) {
    // Categories created from here always match whatever the Add-on toggle
    // is currently set to, so the new category shows up in the right list.
    const created = await createCategory({ name, type: isAddon ? "ADDON" : "RECIPE" });
    setQuickAddedCategories((prev) => [...prev, created]);
    onCategoryCreated?.(created);
    // Appended to the end of the current selection — it only becomes primary
    // if it's the first (and only) category selected.
    setSelectedCategories((prev) => [...prev, created]);
    clearFieldError("categoryIds");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError({ message: "Please fill in the required fields highlighted below.", showConnectDriveLink: false });
      return;
    }

    const trimmedName = name.trim();

    setIsSubmitting(true);
    setError(null);
    try {
      const trimmedDescription = description.trim();
      const trimmedServingSize = servingSize.trim();
      const trimmedChefTip = chefTip.trim();
      const trimmedCoachInsight = coachInsight.trim();
      const trimmedInstructions = instructions.trim();
      const trimmedStorageInfo = storageInfo.trim();

      const payload: RecipeFormPayload = {
        name: trimmedName,
        categoryIds: selectedCategories.map((category) => category.id),
        handPortion: "",
        servingCount: Number(servingCount),
        isAddon,
        ingredients: rows.map((row) => ({
          ingredientId: row.ingredient!.id,
          quantity: Number(row.quantity),
          unit: row.unit.trim(),
          kcal: Number(row.kcal) || 0,
          protein: Number(row.protein) || 0,
          carbs: Number(row.carbs) || 0,
          fat: Number(row.fat) || 0,
          fiber: Number(row.fiber) || 0,
        })),
        // Omit entirely when creating with a blank description (backend leaves it
        // unset); once the recipe exists, always send it so clearing the field
        // explicitly clears the saved value (the backend treats "" as "set it").
        ...((trimmedDescription || createdRecipeId) && { description: trimmedDescription }),
        ...((trimmedServingSize || createdRecipeId) && { servingSize: trimmedServingSize }),
        // No longer required on the frontend — always sent, as "" when left blank.
        chefTip: trimmedChefTip,
        coachInsight: trimmedCoachInsight,
        instructions: trimmedInstructions,
        storageInfo: trimmedStorageInfo,
      };

      // Create (or update, if this dialog already created/opened on a
      // recipe) first, then use the id that comes back to apply the image
      // change — the upload/delete endpoints are keyed by recipe id and
      // can't run before the recipe exists.
      let recipe = createdRecipeId ? await onUpdate(createdRecipeId, payload) : await onCreate(payload);
      setCreatedRecipeId(recipe.id);

      try {
        if (pendingImageAction.type === "upload") {
          recipe = await uploadRecipeImage(recipe.id, pendingImageAction.file);
        } else if (pendingImageAction.type === "remove") {
          recipe = await deleteRecipeImage(recipe.id);
        }
      } catch (imageError) {
        // The recipe itself is already saved at this point — surface the
        // image failure specifically and let the admin retry just that part
        // (createdRecipeId is already set, so retrying updates rather than
        // re-creating).
        setError(imageStepErrorMessage(imageError));
        return;
      }

      setImageUrl(recipe.imageUrl);
      setPendingImageAction({ type: "none" });
      onImageChange?.(recipe);
      onClose();
    } catch (submitError) {
      if (submitError instanceof ApiError) {
        setError({
          message: submitError.details?.[0]?.message ?? submitError.message,
          showConnectDriveLink: false,
        });
      } else {
        setError({ message: "Something went wrong. Please try again.", showConnectDriveLink: false });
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
      maxWidth="md"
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
            {error && (
              <Alert severity="error">
                {error.message}
                {error.showConnectDriveLink && (
                  <>
                    {" "}
                    <Link component={NextLink} href="/settings/integrations">
                      Go to Settings
                    </Link>
                  </>
                )}
              </Alert>
            )}

            <FormControlLabel
              sx={{ alignSelf: "flex-start" }}
              control={
                <Switch
                  checked={isAddon}
                  onChange={(event) => {
                    const next = event.target.checked;
                    setIsAddon(next);
                    setSelectedCategories([]);
                    clearFieldError("categoryIds");
                    clearFieldError("servingCount");
                  }}
                  disabled={isSubmitting}
                />
              }
              label="Is this an add-on?"
            />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                autoFocus
                label="Recipe name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  clearFieldError("name");
                }}
                slotProps={{ htmlInput: { maxLength: NAME_MAX_LENGTH } }}
                disabled={isSubmitting}
                required
                error={Boolean(fieldErrors.name)}
                helperText={fieldErrors.name}
                fullWidth
              />
              <Stack direction="row" spacing={0.5} sx={{ width: "100%", alignItems: "flex-start" }}>
                <Autocomplete<CategorySummary, true, false, false>
                  multiple
                  options={categoryOptions}
                  value={selectedCategories}
                  onChange={(_event, newValue) => {
                    setSelectedCategories(newValue);
                    clearFieldError("categoryIds");
                  }}
                  getOptionLabel={(category) => category.name}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  disabled={isSubmitting}
                  disableCloseOnSelect
                  sx={{ flex: 1, minWidth: 0 }}
                  renderOption={(optionProps, category, { selected }) => {
                    const { key, ...restOptionProps } = optionProps;
                    return (
                      <Box
                        component="li"
                        key={key}
                        {...restOptionProps}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                          bgcolor: selected ? (theme) => alpha(theme.palette.primary.main, 0.24) : undefined,
                          "&:hover": {
                            bgcolor: selected ? (theme) => alpha(theme.palette.primary.main, 0.32) : "action.hover",
                          },
                        }}
                      >
                        <Typography
                          component="span"
                          sx={{ fontWeight: selected ? 700 : 400, color: selected ? "primary.main" : "text.primary" }}
                        >
                          {category.name}
                        </Typography>
                        {selected && <CheckIcon fontSize="small" color="primary" />}
                      </Box>
                    );
                  }}
                  renderValue={(tagValue, getItemProps) =>
                    tagValue.map((category, index) => {
                      const { key, ...tagProps } = getItemProps({ index });
                      return (
                        <Chip
                          key={key}
                          label={index === 0 ? `${category.name} (Primary)` : category.name}
                          size="small"
                          color={index === 0 ? "primary" : "default"}
                          variant={index === 0 ? "filled" : "outlined"}
                          {...tagProps}
                        />
                      );
                    })
                  }
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Categories"
                      required
                      error={Boolean(fieldErrors.categoryIds)}
                      helperText={
                        fieldErrors.categoryIds ??
                        "The first category selected is the primary category, used for image folder matching."
                      }
                      slotProps={{ ...params.slotProps, inputLabel: { ...params.slotProps?.inputLabel, shrink: true } }}
                    />
                  )}
                />
                <Tooltip title={isAddon ? "Add add-on category" : "Add category"}>
                  <IconButton
                    onClick={() => setIsAddCategoryOpen(true)}
                    disabled={isSubmitting}
                    aria-label={isAddon ? "Add add-on category" : "Add category"}
                    sx={{ mt: 1, border: "1px solid", borderColor: "divider" }}
                  >
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
              <TextField
                select
                label="Serving count"
                value={servingCount}
                onChange={(event) => {
                  setServingCount(Number(event.target.value));
                  clearFieldError("servingCount");
                }}
                disabled={isSubmitting}
                required
                error={Boolean(fieldErrors.servingCount)}
                helperText={fieldErrors.servingCount}
                fullWidth
                slotProps={{ inputLabel: { shrink: true } }}
              >
                <MenuItem value="" disabled>
                  Select a serving count
                </MenuItem>
                {SERVING_COUNT_OPTIONS.map((option) => (
                  <MenuItem key={option} value={option}>
                    {option}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <TextField
              label="Serving size"
              value={servingSize}
              onChange={(event) => setServingSize(event.target.value)}
              slotProps={{ htmlInput: { maxLength: SERVING_SIZE_MAX_LENGTH } }}
              disabled={isSubmitting}
              placeholder="e.g. 4-6 servings"
              fullWidth
            />

            <TextField
              label="Description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              slotProps={{ htmlInput: { maxLength: DESCRIPTION_MAX_LENGTH } }}
              disabled={isSubmitting}
              multiline
              minRows={2}
              fullWidth
            />

            <Divider />

            <RecipeImageUpload
              imageUrl={imageUrl}
              pendingAction={pendingImageAction}
              onChange={setPendingImageAction}
              disabled={isSubmitting}
            />

            <Divider />

            <Stack spacing={1.5}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: fieldErrors.ingredients ? "error.main" : undefined }}>
                Ingredients <Typography component="span" sx={{ color: "error.main" }}>*</Typography>
              </Typography>
              {fieldErrors.ingredients && <Alert severity="error">{fieldErrors.ingredients}</Alert>}
              {rows.map((row) => (
                <RecipeIngredientLineRow
                  key={row.key}
                  row={row}
                  disabled={isSubmitting}
                  errors={fieldErrors.rows?.[row.key]}
                  onChange={(patch) => updateRow(row.key, patch)}
                  onRemove={() => removeRow(row.key)}
                />
              ))}
              <Button startIcon={<AddIcon />} onClick={addRow} disabled={isSubmitting} sx={{ alignSelf: "flex-start" }}>
                Add ingredient
              </Button>
            </Stack>

            <Paper variant="outlined" sx={{ p: 2, borderRadius: "12px", bgcolor: "action.hover" }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
                Totals (computed from the ingredients above — saving here recalculates them)
              </Typography>
              <Typography sx={{ fontWeight: 700 }}>
                {sumField(rows, "kcal")} kcal · P {sumField(rows, "protein")}g · C {sumField(rows, "carbs")}g · F{" "}
                {sumField(rows, "fat")}g · Fiber {sumField(rows, "fiber")}g
              </Typography>
            </Paper>

            <Divider />

            <Stack spacing={2}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Additional Information
              </Typography>
              <ChipListField
                label="Chef Tip"
                value={chefTip}
                onChange={setChefTip}
                maxLength={CHEF_TIP_MAX_LENGTH}
                disabled={isSubmitting}
                placeholder="Add a chef tip"
              />

              <ChipListField
                label="Instructions"
                value={instructions}
                onChange={setInstructions}
                maxLength={INSTRUCTIONS_MAX_LENGTH}
                disabled={isSubmitting}
                placeholder="Add a step"
              />
              <ChipListField
                label="Storage, Freezing, Reheating"
                value={storageInfo}
                onChange={setStorageInfo}
                maxLength={STORAGE_INFO_MAX_LENGTH}
                disabled={isSubmitting}
                placeholder="Add details"
                categoryOptions={STORAGE_CATEGORY_OPTIONS}
              />

              <TextField
                label="Coach's Insight"
                value={coachInsight}
                onChange={(event) => setCoachInsight(event.target.value)}
                slotProps={{ htmlInput: { maxLength: COACH_INSIGHT_MAX_LENGTH } }}
                disabled={isSubmitting}
                multiline
                minRows={2}
                fullWidth
              />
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
        title={isAddon ? "Add Add-on Category" : "Add Category"}
        onClose={() => setIsAddCategoryOpen(false)}
        onSubmit={handleCreateCategory}
      />
    </Dialog>
  );
}
