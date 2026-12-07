import { describe, it, expect, vi, afterEach } from "vitest";
import { apiFetch, AuthError, type ApiError } from "@/lib/utils/api";

function mockFetchOnce(status: number, body: unknown) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }));
}

async function catchError(url: string): Promise<ApiError> {
  try {
    await apiFetch(url);
  } catch (err) {
    return err as ApiError;
  }
  throw new Error("Expected apiFetch to throw");
}

describe("apiFetch", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns parsed body on success", async () => {
    mockFetchOnce(200, { hello: "world" });
    await expect(apiFetch("/x")).resolves.toEqual({ hello: "world" });
  });

  it("throws AuthError on 401 with standard shape", async () => {
    mockFetchOnce(401, {
      success: false,
      error: { code: "UNAUTHENTICATED", message: "Unauthorized." },
    });
    const err = await catchError("/x");
    expect(err).toBeInstanceOf(AuthError);
    expect(err.message).toBe("Unauthorized.");
    expect(err.code).toBe("UNAUTHENTICATED");
    expect(err.status).toBe(401);
  });

  it("throws AuthError with default message when 401 body lacks message", async () => {
    mockFetchOnce(401, { success: false, error: { code: "UNAUTHENTICATED" } });
    const err = await catchError("/x");
    expect(err).toBeInstanceOf(AuthError);
    expect(err.message).toMatch(/sign in again/i);
  });

  it("throws plain ApiError (not AuthError) on 400", async () => {
    mockFetchOnce(400, {
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Bad input." },
    });
    const err = await catchError("/x");
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(AuthError);
    expect(err.status).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.message).toBe("Bad input.");
  });

  it("throws AuthError on 401 with empty body", async () => {
    mockFetchOnce(401, null);
    const err = await catchError("/x");
    expect(err).toBeInstanceOf(AuthError);
    expect(err.message).toMatch(/sign in again/i);
  });
});
