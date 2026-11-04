export interface ApiErrorPayload {
  statusCode: number;
  code: string;
  message: string;
  requestId?: string;
  timestamp?: string;
  details?: Array<{ field?: string; message: string }>;
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: ApiErrorPayload["details"];

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiError";
    this.statusCode = payload.statusCode;
    this.code = payload.code;
    this.details = payload.details;
  }
}

/**8 Thrown when the API is unreachable or returned a response with no readable error message (e.g. a proxy error page). */
export class NetworkOrUnexpectedError extends Error {
  constructor(message = "Unable to reach the server. Please try again.") {
    super(message);
    this.name = "NetworkOrUnexpectedError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function parseDetails(value: unknown): ApiErrorPayload["details"] {
  if (!Array.isArray(value)) return undefined;
  const details = value.flatMap((entry) => {
    if (typeof entry === "string") return nonEmptyString(entry) ? [{ message: entry }] : [];
    if (!isRecord(entry)) return [];
    const message = nonEmptyString(entry.message);
    if (!message) return [];
    return [{ field: nonEmptyString(entry.field) ?? undefined, message }];
  });
  return details.length > 0 ? details : undefined;
}

/**
 * Builds an ApiError from an error response body, or returns null when the
 * body carries no readable message. Accepts the Fettle envelope
 * ({ statusCode, code, message, details }) as well as framework-default
 * shapes ({ statusCode, message: string | string[], error }) — those come
 * from guards, body-size limits and unhandled exceptions that bypass the
 * envelope, and still hold the real reason the request failed.
 */
export function apiErrorFromPayload(status: number, payload: unknown): ApiError | null {
  if (!isRecord(payload)) return null;

  const details = parseDetails(payload.details) ?? (Array.isArray(payload.message) ? parseDetails(payload.message) : undefined);
  const message =
    nonEmptyString(payload.message) ??
    (details ? details.map((detail) => detail.message).join("; ") : null) ??
    nonEmptyString(payload.error);
  if (!message) return null;

  return new ApiError({
    statusCode: typeof payload.statusCode === "number" ? payload.statusCode : status,
    code: nonEmptyString(payload.code) ?? `HTTP_${status}`,
    message,
    details,
  });
}

/**
 * The message to show the user for a failed request. Prefers the backend's
 * own field-level details, then its message. Anything that isn't an API
 * failure (a thrown TypeError, etc.) gets `fallback` rather than its raw
 * message, which could leak internals.
 */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const detailMessages = [...new Set(error.details?.map((detail) => detail.message))];
    if (detailMessages.length > 0) return detailMessages.join(" ");
    return error.message || fallback;
  }
  if (error instanceof NetworkOrUnexpectedError) {
    return error.message;
  }
  return fallback;
}
