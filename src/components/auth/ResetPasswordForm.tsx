"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import NextLink from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ApiError, NetworkOrUnexpectedError } from "@/lib/http/api-error";
import { resetPassword } from "@/lib/auth/auth-service";
import { PillTextField } from "@/components/auth/PillTextField";
import { EyeIcon, EyeOffIcon, KeyIcon } from "@/components/icons";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;
const PASSWORD_HAS_LETTER = /[A-Za-z]/;
const PASSWORD_HAS_NUMBER = /[0-9]/;
const PASSWORD_HINT = "8-128 characters, with at least one letter and one number.";

function validatePasswordStrength(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} characters.`;
  }
  if (!PASSWORD_HAS_LETTER.test(password) || !PASSWORD_HAS_NUMBER.test(password)) {
    return "Password must contain at least one letter and one number.";
  }
  return null;
}

interface FieldErrors {
  password?: string;
  confirmPassword?: string;
}

/** This same error covers several distinct backend cases (expired/used/wrong-portal/malformed) — deliberately generic, shown as-is. */
function resetPasswordErrorMessage(error: unknown): { message: string; isInvalidToken: boolean } {
  if (error instanceof ApiError) {
    if (error.code === "INVALID_RESET_TOKEN") {
      return { message: error.message, isInvalidToken: false };
    }
    if (error.code === "VALIDATION_ERROR") {
      return { message: error.details?.[0]?.message ?? error.message, isInvalidToken: false };
    }
    return { message: error.message, isInvalidToken: false };
  }
  if (error instanceof NetworkOrUnexpectedError) {
    return { message: error.message, isInvalidToken: false };
  }
  return { message: "Something went wrong. Please try again.", isInvalidToken: false };
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<{ message: string; showRequestNewLink: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // No ?token= at all — don't let the admin fill out and submit a form that
  // can never succeed.
  if (!token) {
    return (
      <Stack spacing={3} sx={{ textAlign: "center" }}>
        <Typography variant="h1" sx={{ fontSize: { xs: 26, sm: 30 } }}>
          Invalid Link
        </Typography>
        <Typography variant="body2" color="text.secondary">
          This password reset link is missing or malformed.
        </Typography>
        <Link component={NextLink} href="/forgot-password" underline="hover" variant="body2">
          Request a new reset link
        </Link>
      </Stack>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Unreachable — the component returns before rendering this form when
    // there's no token — but TypeScript can't see that guard from here.
    if (!token) return;
    setFormError(null);

    const errors: FieldErrors = {};
    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      errors.password = passwordError;
    }
    if (!confirmPassword) {
      errors.confirmPassword = "Confirm your new password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords don't match.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      // Resetting revokes all existing sessions server-side, so there's
      // nothing to sign back into here — send them to login instead.
      await resetPassword(token, password);
      router.push("/login?passwordReset=success");
    } catch (error) {
      const { message, isInvalidToken } = resetPasswordErrorMessage(error);
      setFormError({ message, showRequestNewLink: isInvalidToken });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit}>
      <Stack spacing={3.5}>
        <Stack spacing={1} sx={{ textAlign: "center" }}>
          <Typography variant="h1" sx={{ fontSize: { xs: 26, sm: 30 } }}>
            Reset Password
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Choose a new password for your account.
          </Typography>
        </Stack>

        {formError && (
          <Alert severity="error">
            {formError.message}
            {formError.showRequestNewLink && (
              <>
                {" "}
                <Link component={NextLink} href="/forgot-password">
                  Request a new link
                </Link>
              </>
            )}
          </Alert>
        )}

        <Stack spacing={2}>
          <PillTextField
            label="New Password"
            icon={<KeyIcon />}
            type={showPassword ? "text" : "password"}
            placeholder="Enter your new password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }}
            error={Boolean(fieldErrors.password)}
            helperText={fieldErrors.password ?? PASSWORD_HINT}
            disabled={isSubmitting}
            endAdornment={
              <IconButton
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
                edge="end"
                size="small"
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </IconButton>
            }
          />

          <PillTextField
            label="Confirm Password"
            icon={<KeyIcon />}
            type={showConfirmPassword ? "text" : "password"}
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }}
            error={Boolean(fieldErrors.confirmPassword)}
            helperText={fieldErrors.confirmPassword}
            disabled={isSubmitting}
            endAdornment={
              <IconButton
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                onClick={() => setShowConfirmPassword((value) => !value)}
                edge="end"
                size="small"
              >
                {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
              </IconButton>
            }
          />
        </Stack>

        <Button
          type="submit"
          variant="contained"
          color="primary"
          disabled={isSubmitting}
          sx={{ borderRadius: 999, height: 56, fontSize: 16 }}
        >
          {isSubmitting ? <LoadingSpinner size="small" color="inherit" /> : "Reset Password"}
        </Button>
      </Stack>
    </Box>
  );
}
