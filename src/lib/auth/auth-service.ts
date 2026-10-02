import { apiFetch } from "@/lib/http/api-client";
import type { SignInResponse } from "@/types/auth";

export function signIn(email: string, password: string): Promise<SignInResponse> {
  return apiFetch<SignInResponse>("/auth/signin", {
    method: "POST",
    // "ADMIN" is fixed per-app, not a user choice — the admin frontend always
    // identifies itself this way so the backend can reject non-admin accounts
    // at signin (403 PORTAL_ACCESS_DENIED) instead of after issuing a token.
    body: { email, password, portal: "ADMIN" },
    skipAuthRefresh: true,
  });
}

/** Relies on the httpOnly refresh_token cookie; used to silently restore a session on app load. */
export function refreshSession(): Promise<SignInResponse> {
  return apiFetch<SignInResponse>("/auth/refresh", { method: "POST", skipAuthRefresh: true });
}

export function logout(): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/auth/logout", { method: "POST", skipAuthRefresh: true });
}

/**
 * Response message is deliberately identical whether the email exists,
 * doesn't, or belongs to a non-admin account — don't branch UI on it, just
 * display the returned message as-is. A 429 (already requested within the
 * last 24h) uses the same intentionally vague wording.
 */
export function requestPasswordReset(email: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/auth/admin/forgot-password", {
    method: "POST",
    body: { email },
    skipAuthRefresh: true,
  });
}

/**
 * `token` comes from the `?token=` query param on the emailed reset link.
 * On success, all of that account's existing sessions are revoked
 * server-side — there's no session to carry forward, so callers should
 * redirect to login rather than attempt to sign the user back in.
 */
export function resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/auth/admin/reset-password", {
    method: "POST",
    body: { token, newPassword },
    skipAuthRefresh: true,
  });
}
