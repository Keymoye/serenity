import { ZodError } from "zod";
import {
  DomainError,
  ValidationError,
  NotFoundError,
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
  InternalError,
} from "@/lib/domain/errors";

/**
 * Canonical API error shape.
 *
 * Every API route MUST build its error response with mapErrorToResponse().
 * The shape is stable and consumed by lib/utils/api.ts (apiFetch) and by
 * frontend components that branch on error codes.
 */
export interface ApiErrorDetail {
  code: string;
  message: string;
}

export type StandardErrorResponse = {
  success: false;
  error: ApiErrorDetail;
};

export interface MappedError {
  status: number;
  body: StandardErrorResponse;
}

/**
 * Maps any thrown value to a { status, body } pair for NextResponse.json().
 * Domain errors map to their semantic HTTP status; anything else becomes a
 * generic 500 so unexpected details never leak to the client.
 */
export function mapErrorToResponse(error: unknown): MappedError {
  const { status, code, message } = classifyError(error);
  return {
    status,
    body: {
      success: false,
      error: { code, message },
    },
  };
}

export function classifyError(
  error: unknown,
): { status: number; code: string; message: string } {
  if (error instanceof ZodError) {
    const issues = (error as any).issues ?? (error as any).errors;
    return {
      status: 400,
      code: "VALIDATION_ERROR",
      message: issues?.[0]?.message ?? "Validation error",
    };
  }
  if (error instanceof DomainError) {
    if (error instanceof ValidationError) {
      return { status: 400, code: error.code, message: error.message };
    }
    if (error instanceof NotFoundError) {
      return { status: 404, code: error.code, message: error.message };
    }
    if (error instanceof ConflictError) {
      return { status: 409, code: error.code, message: error.message };
    }
    if (error instanceof UnauthorizedError) {
      return { status: 401, code: error.code, message: error.message };
    }
    if (error instanceof ForbiddenError) {
      return { status: 403, code: error.code, message: error.message };
    }
    if (error instanceof InternalError) {
      return { status: 500, code: error.code, message: error.message };
    }
    // Unknown DomainError subclass — keep its code, treat as server error.
    return { status: 500, code: error.code, message: error.message };
  }
  return { status: 500, code: "INTERNAL_ERROR", message: "Internal server error." };
}