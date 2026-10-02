"use client";

import { useId, type ChangeEventHandler, type FocusEventHandler } from "react";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import FormHelperText from "@mui/material/FormHelperText";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";
import { CheckCircleIcon } from "@/components/icons";

interface PillTextFieldProps {
  /** Visible label rendered above the value, and the input's accessible name. */
  label: string;
  icon: React.ReactNode;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  error?: boolean;
  helperText?: string | null;
  disabled?: boolean;
  /** Custom control on the right (e.g. a show/hide password toggle). Takes precedence over `showSuccess`. */
  endAdornment?: React.ReactNode;
  /** Shows a green checkmark on the right to indicate the value currently passes validation. */
  showSuccess?: boolean;
}

/**
 * The bordered, icon-prefixed input with a static label-above-value layout
 * used across the auth pages in the Figma design. Built on InputBase rather
 * than TextField's outlined/filled/standard variants, since none of them
 * support this "always-visible label inside a plain border" layout without
 * fighting the outlined notch or the standard underline.
 */
export function PillTextField({
  label,
  icon,
  type = "text",
  placeholder,
  autoComplete,
  value,
  onChange,
  onBlur,
  error = false,
  helperText,
  disabled = false,
  endAdornment,
  showSuccess = false,
}: PillTextFieldProps) {
  const inputId = useId();
  const helperTextId = helperText ? `${inputId}-helper-text` : undefined;

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.25,
          px: 2,
          py: 1.25,
          border: "1px solid",
          borderColor: error ? "error.main" : "divider",
          borderRadius: "18px",
          bgcolor: disabled ? "action.disabledBackground" : "background.paper",
          transition: "border-color 0.15s ease",
          "&:focus-within": {
            borderColor: error ? "error.main" : "primary.main",
          },
        }}
      >
        <Box sx={{ color: "text.secondary", display: "flex" }}>{icon}</Box>
        <Divider orientation="vertical" flexItem sx={{ height: 22 }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="label"
            htmlFor={inputId}
            sx={{ display: "block", fontSize: 12, lineHeight: 1.4, color: "text.secondary" }}
          >
            {label}
          </Typography>
          <InputBase
            id={inputId}
            type={type}
            placeholder={placeholder}
            autoComplete={autoComplete}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            disabled={disabled}
            fullWidth
            aria-invalid={error}
            aria-describedby={helperTextId}
            sx={{ fontSize: 15, color: "text.primary", p: 0 }}
          />
        </Box>
        {endAdornment ?? (showSuccess && <CheckCircleIcon />)}
      </Box>
      {helperText && (
        <FormHelperText id={helperTextId} error={error} sx={{ mx: 1.75 }}>
          {helperText}
        </FormHelperText>
      )}
    </Box>
  );
}
