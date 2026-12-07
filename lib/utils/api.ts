// helper for client-side API requests with consistent error handling

import { logger } from "./logger";

/**
 * Canonical error body returned by every API route (see mapErrorToResponse).
 * The legacy flat shape ({ error, code }) is still tolerated for safety.
 */
export interface ApiErrorDetail {
  code: string;
  message: string;
}

export interface ApiErrorResponse {
  success?: boolean;
  error?: ApiErrorDetail | string;
  code?: string;
  message?: string;
  [key: string]: unknown;
}

export interface ApiError extends Error {
  status?: number;
  code?: string;
  body?: ApiErrorResponse;
}

/**
 * Thrown by {@link apiFetch} when a request fails with HTTP 401 — i.e. the
 * caller is not authenticated (no session, or the session expired).
 *
 * UI code can branch on `err instanceof AuthError` to offer a "sign in again"
 * recovery path instead of showing a generic error.
 */
export class AuthError extends Error {
  readonly status = 401;
  code?: string;
  body?: ApiErrorResponse;

  constructor(
    message = "Your session has expired. Please sign in again.",
    opts?: { code?: string; body?: ApiErrorResponse }
  ) {
    super(message);
    this.name = "AuthError";
    this.code = opts?.code;
    this.body = opts?.body;
  }
}

/**
 * Extracts { code, message } from either the standard nested shape
 * ({ error: { code, message } }) or the legacy flat shape ({ error, code }).
 */
function extractErrorDetail(body: ApiErrorResponse | null): { code?: string; message?: string } {
  if (!body) return {};
  if (typeof body.error === "object" && body.error !== null) {
    return { code: body.error.code, message: body.error.message };
  }
  // Legacy flat shape.
  return {
    code: body.code,
    message: typeof body.error === "string" ? body.error : body.message,
  };
}

/**
 * Typed fetch wrapper for API calls.
 * Throws an error with parsed body on
 * non-2xx responses.
 *
 * @param url - API endpoint path
 * @param options - Standard fetch options
 * @returns Parsed JSON response typed as T
 * @throws Error with response body on failure
 */
export async function apiFetch<T = unknown>(
  input: RequestInfo,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(input, {
    credentials: "same-origin",
    ...init,
  });

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    // maybe empty body, ignore
    body = null;
  }

  if (!res.ok) {
    const detail = extractErrorDetail(body as ApiErrorResponse | null);
    logger.warn("apiFetch error", {
      status: res.status,
      code: detail.code,
      body,
    });

    // 401 → typed AuthError so the UI can offer a "sign in again" recovery.
    if (res.status === 401) {
      throw new AuthError(detail.message || "Your session has expired. Please sign in again.", {
        code: detail.code,
        body: body as ApiErrorResponse,
      });
    }

    const error = new Error(
      detail.message || `Request failed with status ${res.status}`
    ) as ApiError;
    error.status = res.status;
    error.code = detail.code;
    error.body = body as ApiErrorResponse;
    throw error;
  }

  return body as T;
}

/**
 * Helper for POST requests with JSON body.
 */
export function postJson<T = unknown>(url: string, data: unknown) {
  return apiFetch<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

/**
 * Helper hook for components that need to call APIs with loading/error state.
 */
import { useState, useCallback } from "react";

export function useApi() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const call = useCallback(
    async <T = unknown>(fn: () => Promise<T>): Promise<T | null> => {
      setLoading(true);
      setError(null);
      setErrorCode(null);
      try {
        const result = await fn();
        setLoading(false);
        return result;
      } catch (err: unknown) {
        const apiErr = err as ApiError;
        logger.error("API call failed", err);
        setError(apiErr.message || "Something went wrong");
        setErrorCode(apiErr.code || null);
        setLoading(false);
        return null;
      }
    },
    []
  );

  return { loading, error, errorCode, call, setError, setErrorCode };
}