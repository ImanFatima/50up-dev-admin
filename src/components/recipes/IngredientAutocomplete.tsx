"use client";

import { useEffect, useState, useTransition } from "react";
import AddIcon from "@mui/icons-material/Add";
import Autocomplete from "@mui/material/Autocomplete";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useAuth } from "@/lib/auth/auth-context";
import { listCategoriesForSelection } from "@/lib/categories/categories-service";
import { listIngredients } from "@/lib/ingredients/ingredients-service";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { QuickAddIngredientDialog } from "@/components/recipes/QuickAddIngredientDialog";

export interface IngredientOption {
  id: string;
  name: string;
  categoryId: string;
}

interface IngredientAutocompleteProps {
  value: IngredientOption | null;
  onChange: (option: IngredientOption | null) => void;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
}

const SEARCH_DEBOUNCE_MS = 300;
const RESULTS_LIMIT = 20;

/** Debounced server-side search across the full ingredient catalog (GET /admin/ingredients). */
export function IngredientAutocomplete({
  value,
  onChange,
  disabled,
  required,
  error,
  helperText,
}: IngredientAutocompleteProps) {
  const { accessToken } = useAuth();
  const [inputValue, setInputValue] = useState(value?.name ?? "");
  const [options, setOptions] = useState<IngredientOption[]>([]);
  const [categoryNameById, setCategoryNameById] = useState<Map<string, string>>(new Map());
  const [isLoading, startFetchTransition] = useTransition();
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    const handle = setTimeout(() => {
      startFetchTransition(async () => {
        try {
          const result = await listIngredients({
            search: inputValue || undefined,
            limit: RESULTS_LIMIT,
          });
          if (!cancelled) {
            setOptions(
              result.ingredients.map((ingredient) => ({
                id: ingredient.id,
                name: ingredient.name,
                categoryId: ingredient.categoryId,
              }))
            );
          }
        } catch {
          if (!cancelled) setOptions([]);
        }
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [accessToken, inputValue, startFetchTransition]);

  // The same ingredient name can exist under different grocery categories —
  // shown alongside each option so the admin can tell them apart while
  // picking (also fixes a duplicate-key warning: without this, two options
  // sharing a name would otherwise share MUI's default label-derived key).
  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    listCategoriesForSelection("GROCERY")
      .then((categories) => {
        if (!cancelled) {
          setCategoryNameById(new Map(categories.map((category) => [category.id, category.name])));
        }
      })
      .catch(() => {
        // Non-critical — options just fall back to showing the ingredient name alone.
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const availableOptions =
    value && !options.some((option) => option.id === value.id) ? [value, ...options] : options;

  function formatOptionLabel(option: IngredientOption): string {
    const categoryName = categoryNameById.get(option.categoryId);
    return categoryName ? `${option.name} (${categoryName})` : option.name;
  }

  return (
    <Stack direction="row" spacing={0.5} sx={{ width: "100%", alignItems: "flex-start" }}>
      <Autocomplete
        value={value}
        onChange={(_event, next) => onChange(next)}
        inputValue={inputValue}
        onInputChange={(_event, next) => setInputValue(next)}
        options={availableOptions}
        getOptionLabel={formatOptionLabel}
        getOptionKey={(option) => option.id}
        isOptionEqualToValue={(option, selected) => option.id === selected.id}
        loading={isLoading}
        disabled={disabled}
        sx={{ flex: 1, minWidth: 0 }}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Ingredient"
            size="small"
            required={required}
            error={error}
            helperText={helperText}
            slotProps={{
              ...params.slotProps,
              input: {
                ...params.slotProps.input,
                endAdornment: (
                  <>
                    {isLoading ? <LoadingSpinner size="small" /> : null}
                    {params.slotProps.input.endAdornment}
                  </>
                ),
              },
            }}
          />
        )}
      />
      <Tooltip title="Add new ingredient">
        <IconButton
          onClick={() => setIsQuickAddOpen(true)}
          disabled={disabled}
          size="small"
          aria-label="Add ingredient"
          sx={{ mt: 0.5, border: "1px solid", borderColor: "divider" }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <QuickAddIngredientDialog
        open={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        onCreated={(created) => {
          setOptions((prev) => [created, ...prev.filter((option) => option.id !== created.id)]);
          setInputValue(created.name);
          onChange(created);
        }}
      />
    </Stack>
  );
}
