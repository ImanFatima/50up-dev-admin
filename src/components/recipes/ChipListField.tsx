"use client";

import { useState, type KeyboardEvent } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/** Chips are joined with this separator into the single string the backend field actually stores. */
const CHIP_SEPARATOR = "<br>";

interface ChipListFieldProps {
  label: string;
  /** The full backend string — chips are derived by splitting on the `<br>` separator, so this stays the single source of truth. */
  value: string;
  onChange: (value: string) => void;
  /** Max length of the joined string (matches the backend field's limit), not any single chip. */
  maxLength: number;
  disabled?: boolean;
  placeholder?: string;
  /** When provided, each chip is prefixed with a category picked from this list (e.g. "Storage: ..."). */
  categoryOptions?: readonly string[];
  required?: boolean;
  /** Shown when the field itself is invalid (e.g. required but empty) — distinct from the internal "too long" error below. */
  error?: boolean;
  helperText?: string;
}

/**
 * Add-one-at-a-time chip entry for a field the backend stores as a single
 * string. Each chip becomes one line, joined with `<br>` on save so the
 * saved text renders as separate lines wherever it's displayed as HTML.
 */
export function ChipListField({
  label,
  value,
  onChange,
  maxLength,
  disabled,
  placeholder,
  categoryOptions,
  required,
  error,
  helperText,
}: ChipListFieldProps) {
  const chips = value ? value.split(CHIP_SEPARATOR) : [];

  const [draftText, setDraftText] = useState("");
  const [draftCategory, setDraftCategory] = useState(categoryOptions?.[0] ?? "");
  const [lengthError, setLengthError] = useState<string | null>(null);

  function handleAdd() {
    const trimmed = draftText.trim();
    if (!trimmed) return;

    const chipText = categoryOptions ? `${draftCategory}: ${trimmed}` : trimmed;
    const next = [...chips, chipText].join(CHIP_SEPARATOR);
    if (next.length > maxLength) {
      setLengthError(`${label} is too long once combined — remove something first.`);
      return;
    }

    setLengthError(null);
    onChange(next);
    setDraftText("");
  }

  function handleRemove(index: number) {
    onChange(chips.filter((_, chipIndex) => chipIndex !== index).join(CHIP_SEPARATOR));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAdd();
    }
  }

  return (
    <Stack spacing={1}>
      <Typography variant="body2" sx={{ fontWeight: 600, color: error ? "error.main" : undefined }}>
        {label}
        {required && (
          <Typography component="span" sx={{ color: "error.main" }}>
            {" "}
            *
          </Typography>
        )}
      </Typography>

      <Stack direction="row" spacing={1}>
        {categoryOptions && (
          <TextField
            select
            size="small"
            value={draftCategory}
            onChange={(event) => setDraftCategory(event.target.value)}
            disabled={disabled}
            sx={{ minWidth: 140 }}
          >
            {categoryOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          size="small"
          fullWidth
          placeholder={placeholder}
          value={draftText}
          onChange={(event) => setDraftText(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          error={error && chips.length === 0}
        />
        <Button variant="outlined" onClick={handleAdd} disabled={disabled || !draftText.trim()}>
          Add
        </Button>
      </Stack>

      {chips.length > 0 && (
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
          {chips.map((chip, index) => (
            <Chip
              key={`${index}-${chip}`}
              label={chip}
              onDelete={disabled ? undefined : () => handleRemove(index)}
            />
          ))}
        </Stack>
      )}

      {lengthError && <Alert severity="error">{lengthError}</Alert>}
      {!lengthError && error && helperText && <Alert severity="error">{helperText}</Alert>}
    </Stack>
  );
}
