import { NextResponse } from "next/server";
import { InternalError, UnauthorizedError, ValidationError } from "../domain/errors";
import { validatePassword } from "../domain/validation";
import type { ProfileId } from "../domain/brand";
import { createProfileRepository, type ProfileRepository } from "../infra/supabase/profile.repo";
import { createAuthRepository, type AuthRepository } from "../infra/supabase/auth.repo";

export interface ProfileContext {
  userId: string;
  profileId: ProfileId;
  /** The user's email — needed to verify the current password on change. */
  email: string;
}

export interface ProfileDependencies {
  profileRepo: ProfileRepository;
  authRepo: AuthRepository;
}

function createDefaultDeps(): ProfileDependencies {
  return {
    profileRepo: createProfileRepository(),
    authRepo: createAuthRepository(),
  };
}

export async function updateProfile(
  input: { name: string; phone?: string | null; avatar_url?: string | null },
  context: ProfileContext,
  deps: ProfileDependencies = createDefaultDeps(),
): Promise<void> {
  if (!context?.userId || !context?.profileId) {
    throw new UnauthorizedError("Unauthorized.");
  }
  if (!input.name) {
    throw new ValidationError("Invalid profile data.");
  }
  try {
    await deps.profileRepo.updateProfile(context.profileId, {
      name: input.name,
      phone: input.phone ?? null,
      avatar_url: input.avatar_url,
    });
  } catch (error) {
    throw new InternalError("UPDATE_FAILED", "Unable to update profile.", { error });
  }
}

export async function updatePasswordForCurrentUser(
  input: { currentPassword: string; newPassword: string },
  context: ProfileContext,
  deps: ProfileDependencies = createDefaultDeps(),
  response?: NextResponse,
): Promise<void> {
  if (!context?.userId) {
    throw new UnauthorizedError("Unauthorized.");
  }

  const policyError = validatePassword(input.newPassword);
  if (policyError) {
    throw new ValidationError(policyError);
  }

  try {
    // Verify the current password first (Supabase cookie sessions require the
    // current password to change it). A wrong password surfaces as a generic
    // 401 so we don't reveal which field failed.
    try {
      await deps.authRepo.signInWithPassword(context.email, input.currentPassword, response);
    } catch {
      throw new UnauthorizedError("Current password is incorrect.");
    }
    await deps.authRepo.updatePassword(input.newPassword, response);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new InternalError("UPDATE_FAILED", "Unable to update password.", { error });
  }
}

