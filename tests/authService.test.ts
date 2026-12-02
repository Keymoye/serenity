// tests/authService.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";

// Capture next/navigation redirects instead of throwing the real error.
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    const err = new Error("NEXT_REDIRECT") as Error & {
      digest?: string;
      path?: string;
    };
    err.digest = "NEXT_REDIRECT";
    err.path = path;
    throw err;
  },
}));

// Mock the infra layer the facade depends on.
vi.mock("@/lib/infra/supabase/currentUser", () => ({
  getCurrentUser: vi.fn(),
  getCurrentUserResultCached: vi.fn(),
}));

import { getCurrentUserResultCached } from "@/lib/infra/supabase/currentUser";
import {
  requireCustomer,
  requireAdmin,
  requireCurrentUser,
  isAdminUser,
} from "@/lib/services/authService";
import { UnauthorizedError, ForbiddenError, InternalError } from "@/lib/domain/errors";

function mockResult(result: unknown) {
  (getCurrentUserResultCached as ReturnType<typeof vi.fn>).mockResolvedValue(result);
}

const okCustomer = {
  status: "ok" as const,
  user: { id: "u1" },
  profile: { id: "p1", role: "customer" as const },
};
const okAdmin = {
  status: "ok" as const,
  user: { id: "a1" },
  profile: { id: "pa1", role: "admin" as const },
};
const signedOut = { status: "no-user" as const };
const badSession = { status: "user-error" as const };
const noProfile = { status: "no-profile" as const };
const transientDb = { status: "profile-error" as const };

describe("auth guard facade (U3/U5)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("requireCustomer — throw mode (API routes)", () => {
    it("returns the user for a signed-in customer", async () => {
      mockResult(okCustomer);
      const current = await requireCustomer({ mode: "throw", route: "test" });
      expect(current.user.id).toBe("u1");
      expect(current.profile!.id).toBe("p1");
    });

    it("returns the user for an admin (admins may book)", async () => {
      mockResult(okAdmin);
      const current = await requireCustomer({ mode: "throw" });
      expect(current.user.id).toBe("a1");
    });

    it("throws UnauthorizedError when signed out", async () => {
      mockResult(signedOut);
      await expect(requireCustomer({ mode: "throw" })).rejects.toBeInstanceOf(
        UnauthorizedError,
      );
    });

    it("throws UnauthorizedError when the session is invalid", async () => {
      mockResult(badSession);
      await expect(requireCustomer({ mode: "throw" })).rejects.toBeInstanceOf(
        UnauthorizedError,
      );
    });

    it("throws ForbiddenError when the profile row is missing (S3 case)", async () => {
      mockResult(noProfile);
      await expect(requireCustomer({ mode: "throw" })).rejects.toBeInstanceOf(
        ForbiddenError,
      );
    });

    it("throws InternalError on transient DB failure (not 401)", async () => {
      mockResult(transientDb);
      await expect(requireCustomer({ mode: "throw" })).rejects.toMatchObject({
        name: "InternalError",
        code: "AUTH_CHECK_FAILED",
      });
    });
  });

  describe("requireCustomer — redirect mode (server components)", () => {
    it("redirects to /auth/login when signed out", async () => {
      mockResult(signedOut);
      await expect(requireCustomer({ mode: "redirect" })).rejects.toMatchObject({
        digest: "NEXT_REDIRECT",
        path: "/auth/login",
      });
    });

    it("redirects to /auth/setup when profile is missing (S3 case)", async () => {
      mockResult(noProfile);
      await expect(requireCustomer({ mode: "redirect" })).rejects.toMatchObject({
        digest: "NEXT_REDIRECT",
        path: "/auth/setup",
      });
    });

    it("honours a custom redirectTo", async () => {
      mockResult(signedOut);
      await expect(
        requireCustomer({ mode: "redirect", redirectTo: "/auth/login?next=%2Fbook" }),
      ).rejects.toMatchObject({
        digest: "NEXT_REDIRECT",
        path: "/auth/login?next=%2Fbook",
      });
    });

    it("resolves for a signed-in customer", async () => {
      mockResult(okCustomer);
      const current = await requireCustomer({ mode: "redirect" });
      expect(current.user.id).toBe("u1");
    });
  });

  describe("requireAdmin — throw mode (API routes)", () => {
    it("returns the user for an admin", async () => {
      mockResult(okAdmin);
      const current = await requireAdmin({ mode: "throw" });
      expect(current.profile!.role).toBe("admin");
    });

    it("throws UnauthorizedError when signed out", async () => {
      mockResult(signedOut);
      await expect(requireAdmin({ mode: "throw" })).rejects.toBeInstanceOf(
        UnauthorizedError,
      );
    });

    it("throws ForbiddenError for a non-admin", async () => {
      mockResult(okCustomer);
      await expect(requireAdmin({ mode: "throw" })).rejects.toBeInstanceOf(
        ForbiddenError,
      );
    });
  });

  describe("requireAdmin — redirect mode (admin layout)", () => {
    it("redirects to /auth/login when signed out", async () => {
      mockResult(signedOut);
      await expect(requireAdmin({ mode: "redirect" })).rejects.toMatchObject({
        digest: "NEXT_REDIRECT",
        path: "/auth/login",
      });
    });

    it("redirects a customer to /dashboard (deniedTo)", async () => {
      mockResult(okCustomer);
      await expect(requireAdmin({ mode: "redirect" })).rejects.toMatchObject({
        digest: "NEXT_REDIRECT",
        path: "/dashboard",
      });
    });

    it("resolves for an admin", async () => {
      mockResult(okAdmin);
      const current = await requireAdmin({ mode: "redirect" });
      expect(current.user.id).toBe("a1");
    });
  });

  describe("requireCurrentUser — null mode (navbar)", () => {
    it("returns null when signed out", async () => {
      mockResult(signedOut);
      await expect(requireCurrentUser()).resolves.toBeNull();
    });

    it("returns null on transient DB failure (never throws)", async () => {
      mockResult(transientDb);
      await expect(requireCurrentUser()).resolves.toBeNull();
    });

    it("returns the user when signed in", async () => {
      mockResult(okCustomer);
      const current = await requireCurrentUser();
      expect(current?.user.id).toBe("u1");
    });
  });

  describe("isAdminUser", () => {
    it("is true for admins", async () => {
      mockResult(okAdmin);
      await expect(isAdminUser()).resolves.toBe(true);
    });

    it("is false for customers", async () => {
      mockResult(okCustomer);
      await expect(isAdminUser()).resolves.toBe(false);
    });
  });
});
