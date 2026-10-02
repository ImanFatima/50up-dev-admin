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

/** Thrown when the API is unreachable or returned a non-JSON response (e.g. a route that doesn't exist yet). */
export class NetworkOrUnexpectedError extends Error {
  constructor(message = "Unable to reach the server. Please try again.") {
    super(message);
    this.name = "NetworkOrUnexpectedError";
  }
}
