import { isAxiosError } from "axios";

type ApiErrorDetails = {
  status?: number;
  code?: string;
  details?: unknown;
  retryAfterSeconds?: number;
};

export class ApiError extends Error {
  status?: number;
  code?: string;
  details?: unknown;
  retryAfterSeconds?: number;

  constructor(message: string, details: ApiErrorDetails = {}) {
    super(message);
    this.name = "ApiError";
    this.status = details.status;
    this.code = details.code;
    this.details = details.details;
    this.retryAfterSeconds = details.retryAfterSeconds;
  }
}

function extractMessage(data: unknown): string | undefined {
  if (typeof data === "string") {
    return data.trim() || undefined;
  }

  if (!data || typeof data !== "object") {
    return undefined;
  }

  const record = data as Record<string, unknown>;

  if (record.errors && typeof record.errors === "object") {
    const first = Object.values(record.errors)[0];

    if (Array.isArray(first) && typeof first[0] === "string") {
      return first[0];
    }

    if (typeof first === "string") {
      return first;
    }
  }

  if (typeof record.message === "string" && record.message.trim()) {
    return record.message;
  }

  if (typeof record.error === "string" && record.error.trim()) {
    return record.error;
  }

  return undefined;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getApiErrorStatus(error: unknown): number | undefined {
  if (isApiError(error)) {
    return error.status;
  }

  if (isAxiosError(error)) {
    return error.response?.status;
  }

  return undefined;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (isApiError(error)) {
    return error.message;
  }

  if (isAxiosError(error)) {
    const message = extractMessage(error.response?.data);

    if (message) {
      return message;
    }

    const status = error.response?.status;

    if (status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (status === 403) {
      return "You do not have permission to perform this action.";
    }

    if (status === 429) {
      return "Too many requests. Please wait and try again.";
    }

    if (error.response) {
      return `Request failed with status ${status}.`;
    }

    return "Network unavailable. Check your connection and try again.";
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export function getRetryAfterSeconds(error: unknown): number | undefined {
  const retryAfter = isApiError(error)
    ? error.retryAfterSeconds
    : isAxiosError(error)
      ? Number(error.response?.headers?.["retry-after"])
      : undefined;

  return Number.isFinite(retryAfter) && (retryAfter ?? 0) > 0
    ? Math.ceil(retryAfter as number)
    : undefined;
}