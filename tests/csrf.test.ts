// tests/csrf.test.ts
import { describe, it, expect } from "vitest";
import { verifyCsrfOrigin } from "@/lib/utils/csrf";
import { ForbiddenError } from "@/lib/domain/errors";

describe("verifyCsrfOrigin (S5)", () => {
  it("allows requests with no Origin/Referer (non-browser / direct API call)", () => {
    expect(verifyCsrfOrigin(null, null, "localhost:3000")).toEqual({ ok: true });
  });

  it("allows a matching Origin host", () => {
    const result = verifyCsrfOrigin("http://localhost:3000", null, "localhost:3000");
    expect(result.ok).toBe(true);
  });

  it("allows a matching Origin host with https scheme", () => {
    const result = verifyCsrfOrigin("https://serenity.test", null, "serenity.test");
    expect(result.ok).toBe(true);
  });

  it("rejects a foreign Origin host with ForbiddenError", () => {
    const result = verifyCsrfOrigin("https://evil.com", null, "serenity.test");
    expect(result.ok).toBe(false);
    expect(result.error).toBeInstanceOf(ForbiddenError);
    expect(result.error?.code).toBe("FORBIDDEN");
  });

  it("rejects a foreign Origin on a different port", () => {
    const result = verifyCsrfOrigin("http://localhost:9999", null, "localhost:3000");
    expect(result.ok).toBe(false);
    expect(result.error).toBeInstanceOf(ForbiddenError);
  });

  it("falls back to Referer when Origin is missing", () => {
    const ok = verifyCsrfOrigin(null, "http://localhost:3000/page", "localhost:3000");
    expect(ok.ok).toBe(true);

    const bad = verifyCsrfOrigin(null, "http://evil.com/page", "localhost:3000");
    expect(bad.ok).toBe(false);
    expect(bad.error).toBeInstanceOf(ForbiddenError);
  });

  it("prefers Origin over Referer when both are present", () => {
    // Origin is foreign even though Referer would match.
    const result = verifyCsrfOrigin("http://evil.com", "http://localhost:3000", "localhost:3000");
    expect(result.ok).toBe(false);
  });

  it("rejects a malformed Origin value", () => {
    const result = verifyCsrfOrigin("not-a-url", null, "localhost:3000");
    expect(result.ok).toBe(false);
    expect(result.error).toBeInstanceOf(ForbiddenError);
  });

  it("normalizes a trailing slash on the expected host", () => {
    const result = verifyCsrfOrigin("http://localhost:3000", null, "localhost:3000/");
    expect(result.ok).toBe(true);
  });
});
