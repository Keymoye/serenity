import { describe, it, expect } from "vitest";
import {
  isSafeRedirectPath,
  resolveSafeRedirectPath,
} from "@/lib/utils/safeRedirect";

describe("isSafeRedirectPath", () => {
  it("accepts root-relative internal paths", () => {
    expect(isSafeRedirectPath("/dashboard")).toBe(true);
    expect(isSafeRedirectPath("/book?serviceId=abc-123")).toBe(true);
    expect(isSafeRedirectPath("/admin/settings?tab=profile")).toBe(true);
    expect(isSafeRedirectPath("/")).toBe(true);
  });

  it("rejects absolute URLs (open redirect)", () => {
    expect(isSafeRedirectPath("https://evil.com")).toBe(false);
    expect(isSafeRedirectPath("http://evil.com/path")).toBe(false);
    expect(isSafeRedirectPath("javascript:alert(1)")).toBe(false);
  });

  it("rejects protocol-relative URLs", () => {
    expect(isSafeRedirectPath("//evil.com")).toBe(false);
    expect(isSafeRedirectPath("//evil.com/path")).toBe(false);
  });

  it("rejects backslash tricks", () => {
    expect(isSafeRedirectPath("\\evil.com")).toBe(false);
    expect(isSafeRedirectPath("/\\evil.com")).toBe(false);
  });

  it("rejects control-character smuggling", () => {
    // Browsers strip \t and \n from URLs, so "/\n//evil.com" would
    // normalize to "//evil.com" — a naive startsWith("//") check misses it.
    expect(isSafeRedirectPath("/\n//evil.com")).toBe(false);
    expect(isSafeRedirectPath("/\t/evil.com")).toBe(false);
  });

  it("rejects relative (non-root) paths", () => {
    expect(isSafeRedirectPath("dashboard")).toBe(false);
    expect(isSafeRedirectPath("book")).toBe(false);
  });

  it("rejects empty and non-string input", () => {
    expect(isSafeRedirectPath("")).toBe(false);
    expect(isSafeRedirectPath("   ")).toBe(false);
    expect(isSafeRedirectPath(null)).toBe(false);
    expect(isSafeRedirectPath(undefined)).toBe(false);
    expect(isSafeRedirectPath(123)).toBe(false);
    expect(isSafeRedirectPath({})).toBe(false);
  });

  it("covers the S1 attack vector", () => {
    // Previously passed the `includes("serviceId=")` gate on the login page.
    expect(isSafeRedirectPath("https://evil.com/serviceId=1")).toBe(false);
    // The legitimate middleware-encoded target is safe.
    expect(isSafeRedirectPath("/book?serviceId=1")).toBe(true);
  });
});

describe("resolveSafeRedirectPath", () => {
  it("returns the value when safe", () => {
    expect(resolveSafeRedirectPath("/book?serviceId=1")).toBe(
      "/book?serviceId=1"
    );
  });

  it("returns the fallback when unsafe or missing", () => {
    expect(resolveSafeRedirectPath("https://evil.com/serviceId=1")).toBe(
      "/dashboard"
    );
    expect(resolveSafeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(resolveSafeRedirectPath(null)).toBe("/dashboard");
    expect(resolveSafeRedirectPath(undefined)).toBe("/dashboard");
  });

  it("supports a custom fallback", () => {
    expect(resolveSafeRedirectPath("//evil.com", "/home")).toBe("/home");
  });
});
