import { env } from "@/config/env";
import { ApiError, NetworkOrUnexpectedError, apiErrorFromPayload } from "@/lib/http/api-error";
import { getStoredAccessToken, setStoredAccessToken } from "@/lib/auth/token-store";

interface ApiEnvelope<T, M> {
  data: T;
  meta: M;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

interface ApiFetchOptions extends RequestOptions {
  /**
   * Skips the automatic 401 -> refresh -> retry flow below. Used for the
   * auth bootstrap calls themselves (signin, refresh, logout, forgot-password)
   * where a 401 means "not logged in" / "wrong credentials", not "token expired
   * mid-session" — retrying those via a refresh would be pointless and would
   * mask the real error (e.g. INVALID_CREDENTIALS) with a refresh failure.
   */
  skipAuthRefresh?: boolean;
}

async function sendRequest(
  path: string,
  { body, headers, ...init }: RequestOptions,
  token: string | null
): Promise<Response> {
  // FormData (multipart uploads) must be passed through as-is — JSON.stringify
  // would mangle it, and the browser needs to set its own multipart boundary
  // in Content-Type, so that header is omitted rather than forced to JSON.
  const isFormData = body instanceof FormData;

  try {
    return await fetch(`${env.apiBaseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new NetworkOrUnexpectedError();
  }
}

/** Proxies and gateways answer with their own non-JSON pages; map the common ones to something actionable. */
function messageForUnreadableResponse(status: number): string {
  if (status === 413) return "The request is too large for the server to accept. Try a smaller file.";
  if (status === 502 || status === 503 || status === 504) {
    return `The server is temporarily unavailable (status ${status}). Please try again shortly.`;
  }
  return `The server returned an unexpected response (status ${status}).`;
}

function throwIfErrorPayload(response: Response, payload: unknown): void {
  if (response.ok) return;
  const apiError = apiErrorFromPayload(response.status, payload);
  if (apiError) throw apiError;
  throw new NetworkOrUnexpectedError(messageForUnreadableResponse(response.status));
}

async function performRequest<T, M>(
  path: string,
  requestOptions: RequestOptions,
  token: string | null
): Promise<ApiEnvelope<T, M>> {
  const response = await sendRequest(path, requestOptions, token);

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  throwIfErrorPayload(response, payload);

  if (!payload || typeof payload !== "object" || !("data" in payload)) {
    throw new NetworkOrUnexpectedError();
  }

  return payload as ApiEnvelope<T, M>;
}

/**
 * Same request/auth handling as performRequest, but for endpoints that return
 * a raw file body (e.g. CSV export) instead of the { data, meta } JSON
 * envelope. Error responses are still expected as JSON.
 */
async function performBlobRequest(
  path: string,
  requestOptions: RequestOptions,
  token: string | null
): Promise<Blob> {
  const response = await sendRequest(path, requestOptions, token);

  if (!response.ok) {
    const isJson = response.headers.get("content-type")?.includes("application/json");
    const payload = isJson ? await response.json().catch(() => null) : null;
    throwIfErrorPayload(response, payload);
  }

  return response.blob();
}

/**
 * Single-flight token refresh: if several requests 401 at once, only the
 * first triggers POST /auth/refresh — the rest await and reuse this same
 * promise instead of each firing their own refresh call. The backend rotates
 * refresh tokens with reuse-detection, so parallel refresh calls would look
 * like a stolen-token replay and get the whole session revoked.
 */
let refreshInFlight: Promise<string> | null = null;

function refreshAccessTokenOnce(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = performRequest<{ accessToken: string }, { requestId: string }>(
      "/auth/refresh",
      { method: "POST" },
      null
    )
      .then((envelope) => {
        setStoredAccessToken(envelope.data.accessToken);
        return envelope.data.accessToken;
      })
      .catch((error) => {
        // Refresh token itself is invalid/expired/revoked — the session is
        // really over. Clearing the store lets AuthProvider notice and send
        // the user back to /login.
        setStoredAccessToken(null);
        throw error;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

/**
 * Refreshes the access token and replays the request that 401'd. If the
 * refresh itself fails, the original 401 is surfaced — it's more meaningful
 * than the refresh error. If the refresh succeeds, whatever the replayed
 * request fails with (a validation message, a 404, ...) is the real answer
 * and must reach the user instead of the stale 401.
 */
async function retryWithRefreshedToken<T>(
  originalError: unknown,
  retry: (newToken: string) => Promise<T>
): Promise<T> {
  let newToken: string;
  try {
    newToken = await refreshAccessTokenOnce();
  } catch {
    throw originalError;
  }
  return retry(newToken);
}

/**
 * Wraps fetch for the Fettle API: always sends credentials (needed for the
 * httpOnly refresh_token cookie), attaches the current access token from the
 * shared token store, and throws ApiError for the { statusCode, code,
 * message } error envelope.
 *
 * On a 401 (access token expired — they live 15 minutes), automatically
 * refreshes the token once and retries the original request before giving
 * up. Returns the full { data, meta } success envelope — most callers want
 * `apiFetch`, which unwraps to just `data`; use this directly when an
 * endpoint carries meaningful data in `meta` (e.g. list pagination).
 */
export async function apiFetchEnvelope<T, M = { requestId: string }>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<ApiEnvelope<T, M>> {
  const { skipAuthRefresh, ...requestOptions } = options;
  const token = getStoredAccessToken();

  try {
    return await performRequest<T, M>(path, requestOptions, token);
  } catch (error) {
    const isExpiredToken = error instanceof ApiError && error.statusCode === 401;
    if (!isExpiredToken || skipAuthRefresh) {
      throw error;
    }

    return retryWithRefreshedToken(error, (newToken) => performRequest<T, M>(path, requestOptions, newToken));
  }
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const envelope = await apiFetchEnvelope<T, { requestId: string }>(path, options);
  return envelope.data;
}

/**
 * Same 401 -> refresh -> retry flow as apiFetchEnvelope, for endpoints that
 * return a raw file (e.g. CSV export/template downloads) instead of JSON.
 */
export async function apiFetchBlob(path: string, options: ApiFetchOptions = {}): Promise<Blob> {
  const { skipAuthRefresh, ...requestOptions } = options;
  const token = getStoredAccessToken();

  try {
    return await performBlobRequest(path, requestOptions, token);
  } catch (error) {
    const isExpiredToken = error instanceof ApiError && error.statusCode === 401;
    if (!isExpiredToken || skipAuthRefresh) {
      throw error;
    }

    return retryWithRefreshedToken(error, (newToken) => performBlobRequest(path, requestOptions, newToken));
  }
}
