"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import { useAuth } from "@/lib/auth/auth-context";
import { ApiError, NetworkOrUnexpectedError } from "@/lib/http/api-error";
import { PillTextField } from "@/components/auth/PillTextField";
import { EyeIcon, EyeOffIcon, KeyIcon, MailIcon } from "@/components/icons";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  email?: string;
  password?: string;
}

function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "INVALID_CREDENTIALS":
        return "Incorrect email or password.";
      case "ACCOUNT_INACTIVE":
        return "This account has been deactivated. Contact an administrator.";
      case "PORTAL_ACCESS_DENIED":
        return error.message;
      case "RATE_LIMIT_EXCEEDED":
        return "Too many attempts. Please wait a moment and try again.";
      case "VALIDATION_ERROR":
        return error.details?.[0]?.message ?? "Please check your details and try again.";
      default:
        return error.message || "Something went wrong. Please try again.";
    }
  }
  if (error instanceof NetworkOrUnexpectedError) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export function LoginForm() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { login, logout } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Lazy initializer: derived once from the initial render's query params
  // (the one-time redirect after a successful password reset), rather than
  // set from an effect.
  const [successMessage] = useState<string | null>(() =>
    searchParams.get("passwordReset") === "success" ? "Password updated — please sign in." : null
  );

  useEffect(() => {
    if (searchParams.get("passwordReset")) {
      router.replace(pathname, { scroll: false });
    }
    // Runs once on mount only — the redirect param is one-time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!email.trim()) {
      errors.email = "Email address is required.";
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) {
      errors.password = "Password is required.";
    }
    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await login(email.trim(), password);

      if (user.role !== "ADMIN") {
        await logout();
        setFormError("This account does not have access to the admin portal.");
        return;
      }

      router.push("/dashboard");
    } catch (error) {
      setFormError(loginErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit}>
      <Stack spacing={3.5}>
        <Stack spacing={1} sx={{ textAlign: "center" }}>
          <Typography variant="h1" sx={{ fontSize: { xs: 26, sm: 30 } }}>
            Welcome Back
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Calculate macros, build anchor meals, and track weekly progress —
            all in one calm, premium experience.
          </Typography>
        </Stack>

        {successMessage && <Alert severity="success">{successMessage}</Alert>}
        {formError && <Alert severity="error">{formError}</Alert>}

        <Stack spacing={2}>
          <PillTextField
            label="Email Address"
            icon={<MailIcon />}
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={Boolean(fieldErrors.email)}
            helperText={fieldErrors.email}
            disabled={isSubmitting}
            showSuccess={!fieldErrors.email && EMAIL_PATTERN.test(email.trim())}
          />

          <PillTextField
            label="Password"
            icon={<KeyIcon />}
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={Boolean(fieldErrors.password)}
            helperText={fieldErrors.password}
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
        </Stack>

        <Link
          component={NextLink}
          href="/forgot-password"
          underline="hover"
          variant="body2"
          color="text.secondary"
          sx={{ alignSelf: "flex-end" }}
        >
          Forget Password?
        </Link>

        <Button
          type="submit"
          variant="contained"
          color="primary"
          disabled={isSubmitting}
          sx={{ borderRadius: 999, height: 56, fontSize: 16 }}
        >
          {isSubmitting ? <LoadingSpinner size="small" color="inherit" /> : "Login"}
        </Button>
      </Stack>
    </Box>
  );
}
