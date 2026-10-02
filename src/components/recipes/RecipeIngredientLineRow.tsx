import CloseIcon from "@mui/icons-material/Close";
import Autocomplete from "@mui/material/Autocomplete";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { IngredientAutocomplete, type IngredientOption } from "@/components/recipes/IngredientAutocomplete";

export interface IngredientRowState {
  key: string;
  ingredient: IngredientOption | null;
  quantity: string;
  unit: string;
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
}

export interface IngredientRowErrors {
  ingredient?: string;
  quantity?: string;
  unit?: string;
}

interface RecipeIngredientLineRowProps {
  row: IngredientRowState;
  disabled: boolean;
  errors?: IngredientRowErrors;
  onChange: (patch: Partial<IngredientRowState>) => void;
  onRemove: () => void;
}

const UNIT_MAX_LENGTH = 20;

/**
 * The backend stores the unit verbatim as free text (1-20 chars) — this list
 * is just a frontend convenience for common labels, not a validated set. The
 * admin can type anything else instead (freeSolo).
 */
const COMMON_UNIT_OPTIONS = [
  "gram",
  "kilogram",
  "milliliter",
  "liter",
  "piece",
  "cup",
  "tbsp",
  "tsp",
  "oz",
  "slice",
  "clove",
  "large",
  "medium",
  "small",
];

const MACRO_FIELDS: { key: "protein" | "carbs" | "fat" | "fiber"; label: string }[] = [
  { key: "protein", label: "Protein (g)" },
  { key: "carbs", label: "Carbs (g)" },
  { key: "fat", label: "Fat (g)" },
  { key: "fiber", label: "Fiber (g)" },
];

/** Macros here are hand-entered for this line's specific quantity — there's no per-100g scaling. */
export function RecipeIngredientLineRow({ row, disabled, errors, onChange, onRemove }: RecipeIngredientLineRowProps) {
  return (
    <Paper variant="outlined" sx={{ p: 2, borderRadius: "12px" }}>
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
          <Stack sx={{ flex: 2, minWidth: 0 }}>
            <IngredientAutocomplete
              value={row.ingredient}
              onChange={(ingredient) => onChange({ ingredient })}
              disabled={disabled}
              required
              error={Boolean(errors?.ingredient)}
              helperText={errors?.ingredient}
            />
          </Stack>
          <TextField
            label="Quantity"
            type="number"
            value={row.quantity}
            onChange={(event) => onChange({ quantity: event.target.value })}
            disabled={disabled}
            size="small"
            required
            error={Boolean(errors?.quantity)}
            helperText={errors?.quantity}
            sx={{ flex: 1, minWidth: 90 }}
            slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
          />
          <Autocomplete
            freeSolo
            options={COMMON_UNIT_OPTIONS}
            inputValue={row.unit}
            onInputChange={(_event, next) => onChange({ unit: next.slice(0, UNIT_MAX_LENGTH) })}
            disabled={disabled}
            size="small"
            sx={{ flex: 1, minWidth: 120 }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Unit"
                required
                error={Boolean(errors?.unit)}
                helperText={errors?.unit}
                slotProps={{
                  ...params.slotProps,
                  htmlInput: { ...params.slotProps.htmlInput, maxLength: UNIT_MAX_LENGTH },
                }}
              />
            )}
          />
          <IconButton aria-label="Remove ingredient line" onClick={onRemove} disabled={disabled} size="small" sx={{ mt: 0.5 }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>

        <Stack spacing={0.75}>
          <Typography variant="caption" color="text.secondary">
            Kcal and macros for this quantity — entered directly
          </Typography>
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
            <TextField
              label="Kcal"
              type="number"
              value={row.kcal}
              onChange={(event) => onChange({ kcal: event.target.value })}
              disabled={disabled}
              size="small"
              sx={{ width: 140 }}
              slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
            />
            {MACRO_FIELDS.map((field) => (
              <TextField
                key={field.key}
                label={field.label}
                type="number"
                value={row[field.key]}
                onChange={(event) => onChange({ [field.key]: event.target.value })}
                disabled={disabled}
                size="small"
                sx={{ width: 110 }}
                slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
              />
            ))}
          </Stack>
        </Stack>
      </Stack>
    </Paper>
  );
}
