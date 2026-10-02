"use client";

import { useEffect, useState, useTransition } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { useAuth } from "@/lib/auth/auth-context";
import { listUsers } from "@/lib/users/users-service";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

export interface UserOption {
  id: string;
  email: string;
  /** Null until the user completes onboarding — falls back to email wherever this is displayed. */
  userName: string | null;
  createdAt: string;
}

interface UserPickerAutocompleteProps {
  value: UserOption | null;
  onChange: (option: UserOption | null) => void;
  disabled?: boolean;
}

const SEARCH_DEBOUNCE_MS = 300;
const RESULTS_LIMIT = 20;

function displayLabel(option: UserOption): string {
  return option.userName ?? option.email;
}

/** Debounced server-side search across users (GET /admin/users) — the chart endpoint requires a specific userId. */
export function UserPickerAutocomplete({ value, onChange, disabled }: UserPickerAutocompleteProps) {
  const { accessToken } = useAuth();
  const [inputValue, setInputValue] = useState(value ? displayLabel(value) : "");
  const [options, setOptions] = useState<UserOption[]>([]);
  const [isLoading, startFetchTransition] = useTransition();

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    const handle = setTimeout(() => {
      startFetchTransition(async () => {
        try {
          const result = await listUsers({ search: inputValue || undefined, limit: RESULTS_LIMIT });
          if (!cancelled) {
            setOptions(
              result.users.map((user) => ({
                id: user.id,
                email: user.email,
                userName: user.userName,
                createdAt: user.createdAt,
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

  const availableOptions =
    value && !options.some((option) => option.id === value.id) ? [value, ...options] : options;

  return (
    <Autocomplete
      value={value}
      onChange={(_event, next) => onChange(next)}
      inputValue={inputValue}
      onInputChange={(_event, next) => setInputValue(next)}
      options={availableOptions}
      getOptionLabel={displayLabel}
      isOptionEqualToValue={(option, selected) => option.id === selected.id}
      loading={isLoading}
      disabled={disabled}
      sx={{ minWidth: 260 }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="User"
          size="small"
          placeholder="Search by name or email"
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
  );
}
