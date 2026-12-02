import { describe, it, expect, vi, beforeEach } from "vitest";
import { updatePasswordForCurrentUser } from "@/lib/application/profile.service";
import { ValidationError, UnauthorizedError, InternalError } from "@/lib/domain/errors";
import { toProfileId } from "@/lib/domain/brand";

function makeDeps(overrides: Partial<{
  signInWithPassword: ReturnType<typeof vi.fn>;
  updatePassword: ReturnType<typeof vi.fn>;
}> = {}) {
  return {
    profileRepo: { findById: vi.fn(), updateProfile: vi.fn() },
    authRepo: {
      signInWithPassword:
        overrides.signInWithPassword ?? vi.fn().mockResolvedValue(undefined),
      updatePassword:
        overrides.updatePassword ?? vi.fn().mockResolvedValue(undefined),
    },
  };
}

const context = { userId: "u1", profileId: toProfileId("p1"), email: "a@b.com" };

describe("profile.service – updatePasswordForCurrentUser (U6)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("rejects a password that violates the policy", async () => {
    const deps = makeDeps();
    await expect(
      updatePasswordForCurrentUser(
        { currentPassword: "Old1234", newPassword: "a1" },
        context,
        deps as never
      )
    ).rejects.toThrow(ValidationError);
    expect(deps.authRepo.updatePassword).not.toHaveBeenCalled();
  });

  it("rejects when the current password is wrong", async () => {
    const deps = makeDeps({
      signInWithPassword: vi.fn().mockRejectedValue(new Error("invalid credentials")),
    });
    await expect(
      updatePasswordForCurrentUser(
        { currentPassword: "Wrong123", newPassword: "NewPass1" },
        context,
        deps as never
      )
    ).rejects.toThrow(UnauthorizedError);
    expect(deps.authRepo.updatePassword).not.toHaveBeenCalled();
  });

  it("verifies current password then updates", async () => {
    const deps = makeDeps();
    await updatePasswordForCurrentUser(
      { currentPassword: "Old1234", newPassword: "NewPass1" },
      context,
      deps as never
    );
    expect(deps.authRepo.signInWithPassword).toHaveBeenCalledWith(
      "a@b.com",
      "Old1234",
      undefined,
    );
    expect(deps.authRepo.updatePassword).toHaveBeenCalledWith("NewPass1", undefined);
  });

  it("wraps unexpected update failures as InternalError", async () => {
    const deps = makeDeps({
      updatePassword: vi.fn().mockRejectedValue(new Error("db down")),
    });
    await expect(
      updatePasswordForCurrentUser(
        { currentPassword: "Old1234", newPassword: "NewPass1" },
        context,
        deps as never
      )
    ).rejects.toThrow(InternalError);
  });

  it("rejects when no user is signed in", async () => {
    const deps = makeDeps();
    await expect(
      updatePasswordForCurrentUser(
        { currentPassword: "Old1234", newPassword: "NewPass1" },
        { userId: "", profileId: toProfileId("p1"), email: "a@b.com" },
        deps as never
      )
    ).rejects.toThrow(UnauthorizedError);
  });
});
