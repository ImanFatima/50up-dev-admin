"use client";

import { useState, type FormEvent } from "react";
import NextLink from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ApiError, NetworkOrUnexpectedError } from "@/lib/http/api-error";
import { requestPasswordReset } from "@/lib/auth/auth-service";
import { PillTextField } from "@/components/auth/PillTextField";
import { MailIcon } from "@/components/icons";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function forgotPasswordErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // Both VALIDATION_ERROR (malformed email) and RATE_LIMIT_EXCEEDED
    // (already requested in the last 24h) return safe, deliberately-worded
    // user-facing text already — show it as-is rather than rewriting it.
    return error.details?.[0]?.message ?? error.message;
  }
  if (error instanceof NetworkOrUnexpectedError) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Resend has its own error slot — a 429 here (already requested within the
  // last 24h) shouldn't read as a failure of the original request, which
  // already succeeded.
  const [resendError, setResendError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Email address is required.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailError(null);

    setIsSubmitting(true);
    try {
      // Response is identical regardless of whether the email exists —
      // never branch UI on outcome, just relay the backend's message.
      const result = await requestPasswordReset(trimmedEmail);
      setSuccessMessage(result.message);
    } catch (error) {
      setFormError(forgotPasswordErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  // There's no dedicated resend endpoint — resending is just calling
  // forgot-password again with the same email.
  async function handleResend() {
    setResendError(null);
    setIsResending(true);
    try {
      const result = await requestPasswordReset(email.trim());
      setSuccessMessage(result.message);
    } catch (error) {
      setResendError(forgotPasswordErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  }

  if (successMessage) {
    return (
      <Stack spacing={3} sx={{ textAlign: "center" }}>
        <Typography variant="h1" sx={{ fontSize: { xs: 26, sm: 30 } }}>
          Check Your Email
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {successMessage}
        </Typography>

        {resendError && <Alert severity="error">{resendError}</Alert>}

        <Stack spacing={1.5} sx={{ alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">
            Didn&apos;t get the email?
          </Typography>
          <Button variant="outlined" onClick={handleResend} disabled={isResending} sx={{ borderRadius: 999 }}>
            {isResending ? <LoadingSpinner size="small" /> : "Resend Email"}
          </Button>
        </Stack>

        <Link component={NextLink} href="/login" underline="hover" variant="body2">
          Back to Login
        </Link>
      </Stack>
    );
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit}>
      <Stack spacing={3.5}>
        <Stack spacing={1} sx={{ textAlign: "center" }}>
          <Typography variant="h1" sx={{ fontSize: { xs: 26, sm: 30 } }}>
            Forgot Password?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Enter the email address linked to your account and we&apos;ll send
            you a link to reset your password.
          </Typography>
        </Stack>

        {formError && <Alert severity="error">{formError}</Alert>}

        <PillTextField
          label="Email Address"
          icon={<MailIcon />}
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={Boolean(emailError)}
          helperText={emailError}
          disabled={isSubmitting}
          showSuccess={!emailError && EMAIL_PATTERN.test(email.trim())}
        />

        <Button
          type="submit"
          variant="contained"
          color="primary"
          disabled={isSubmitting}
          sx={{ borderRadius: 999, height: 56, fontSize: 16 }}
        >
          {isSubmitting ? <LoadingSpinner size="small" color="inherit" /> : "Send Reset Link"}
        </Button>

        <Link
          component={NextLink}
          href="/login"
          underline="hover"
          variant="body2"
          color="text.secondary"
          sx={{ alignSelf: "center" }}
        >
          Back to Login
        </Link>
      </Stack>
    </Box>
  );
}
