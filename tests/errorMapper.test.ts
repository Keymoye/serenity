import { describe, it, expect } from "vitest";
import {
  mapErrorToResponse,
  classifyError,
} from "@/lib/utils/errorMapper";
import {
  ValidationError,
  NotFoundError,
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
  InternalError,
  DomainError,
} from "@/lib/domain/errors";

describe("mapErrorToResponse", () => {
  it("maps ValidationError to 400 with standard shape", () => {
    const { status, body } = mapErrorToResponse(new ValidationError("Bad input."));
    expect(status).toBe(400);
    expect(body).toEqual({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Bad input." },
    });
  });

  it("maps NotFoundError to 404", () => {
    const { status, body } = mapErrorToResponse(new NotFoundError("Gone."));
    expect(status).toBe(404);
    expect(body.error).toEqual({ code: "NOT_FOUND", message: "Gone." });
  });

  it("maps ConflictError to 409 with its custom code", () => {
    const { status, body } = mapErrorToResponse(
      new ConflictError("SLOT_TAKEN", "Taken."),
    );
    expect(status).toBe(409);
    expect(body.error).toEqual({ code: "SLOT_TAKEN", message: "Taken." });
  });

  it("maps UnauthorizedError to 401", () => {
    const { status, body } = mapErrorToResponse(new UnauthorizedError());
    expect(status).toBe(401);
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("maps ForbiddenError to 403", () => {
    const { status, body } = mapErrorToResponse(new ForbiddenError());
    expect(status).toBe(403);
    expect(body.error.code).toBe("FORBIDDEN");
  });

  it("maps InternalError to 500", () => {
    const { status, body } = mapErrorToResponse(new InternalError());
    expect(status).toBe(500);
    expect(body.error.code).toBe("INTERNAL_ERROR");
  });

  it("maps unknown values to a generic 500 without leaking details", () => {
    const { status, body } = mapErrorToResponse(new Error("secret db password"));
    expect(status).toBe(500);
    expect(body).toEqual({
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Internal server error." },
    });
  });

  it("maps null and undefined to a generic 500", () => {
    expect(mapErrorToResponse(null).status).toBe(500);
    expect(mapErrorToResponse(undefined).status).toBe(500);
    expect(mapErrorToResponse("boom").status).toBe(500);
  });

  it("maps unknown DomainError subclasses to 500 while keeping their code", () => {
    class CustomDomainError extends DomainError {
      constructor() {
        super("CUSTOM_CODE", "Custom message.");
      }
    }
    const { status, body } = mapErrorToResponse(new CustomDomainError());
    expect(status).toBe(500);
    expect(body.error).toEqual({
      code: "CUSTOM_CODE",
      message: "Custom message.",
    });
  });
});

describe("classifyError", () => {
  it("exposes the same classification used by mapErrorToResponse", () => {
    expect(classifyError(new ValidationError("x"))).toEqual({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "x",
    });
    expect(classifyError(new Error("y"))).toEqual({
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Internal server error.",
    });
  });
});
