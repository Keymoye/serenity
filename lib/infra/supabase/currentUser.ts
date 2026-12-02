import type { User } from "@supabase/supabase-js";
import { cache } from "react";
import type { NextResponse } from "next/server";
import { logger } from "../../utils/logger";
import { getSupabaseServerAuthClient } from "./authClient";
import { getSupabaseUserClient } from "./userClient";

export type AppRole = "customer" | "admin";

export interface AppProfile {
  id: string;
  name: string | null;
  phone: string | null;
  role: AppRole;
  avatar_url?: string | null;
}

export interface CurrentUser {
  user: User;
  /** Null when the user is authenticated but has no profile row yet. */
  profile: AppProfile | null;
  /** True when the user is authenticated but has no profile row yet. */
  profileIncomplete: boolean;
}

/**
 * Discriminated result of an auth lookup.
 *
 * - "ok"            — signed in with a profile row.
 * - "no-user"       — no valid session (not signed in).
 * - "user-error"    — session token invalid/expired (transient).
 * - "profile-error" — Supabase profile query failed (transient).
 * - "no-profile"    — signed in but the profile row is missing (S3 case).
 *
 * The facade (lib/services/authService.ts) maps these to the right
 * guard behaviour (redirect vs. error vs. null).
 */
export type AuthStatus =
  | "ok"
  | "no-user"
  | "user-error"
  | "profile-error"
  | "no-profile";

export type AuthResult =
  | { status: "ok"; user: User; profile: AppProfile }
  | { status: "no-user" }
  | { status: "user-error" }
  | { status: "profile-error" }
  | { status: "no-profile"; user: User };

/**
 * True when a Supabase auth error simply means "nobody is signed in"
 * (F-008b). Anonymous visitors are a normal state, not a failure — logging
 * them as errors floods the logs on every public page view.
 */
function isMissingSessionError(error: unknown): boolean {
  if (!error) return false;
  const name = (error as { name?: string }).name;
  if (name === "AuthSessionMissingError") return true;
  const message = ((error as { message?: string }).message ?? "").toLowerCase();
  return (
    message.includes("session") ||
    message.includes("not authenticated") ||
    message.includes("no auth")
  );
}

/**
 * Core auth lookup — performs the Supabase session + profile queries.
 * NOT request-cached; use {@link getCurrentUser} for callers that may
 * run more than once per request.
 */
async function getCurrentUserResult(response?: NextResponse): Promise<AuthResult> {
  const authClient = await getSupabaseServerAuthClient(response);

  const {
    data: { user },
    error: userError,
  } = await authClient.auth.getUser();

  if (userError) {
    if (isMissingSessionError(userError)) {
      // Anonymous visitor — not an error worth reporting.
      return { status: "no-user" };
    }
    logger.error("Failed to get authenticated user", userError);
    return { status: "user-error" };
  }

  if (!user) return { status: "no-user" };

  // Retry profile fetch once on transient failure (S3: OAuth users without
  // profile row get a second chance before we surface "no-profile").
  let profile: AppProfile | null = null;
  let profileError: Error | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const supabase = await getSupabaseUserClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      profileError = error;
      logger.warn("Profile fetch attempt failed", { attempt: attempt + 1, userId: user.id, error });
      if (attempt === 0) continue; // one retry
    }
    profile = data as AppProfile | null;
    break;
  }

  if (profileError) {
    logger.error("Error loading profile after retry", profileError, { userId: user.id });
    return { status: "profile-error" };
  }

  if (!profile) {
    logger.warn("Profile not found for authenticated user after retry", {
      userId: user.id,
    });
    return { status: "no-profile", user };
  }

  return { status: "ok", user, profile };
}

/**
 * Next.js signals "this route needs to be dynamic" by throwing a special
 * error while prerendering (e.g. `cookies()` outside a dynamic route).
 * It must propagate so Next can bail out of static generation — swallowing it
 * breaks `npm run build` (F-008).
 */
function isDynamicUsageError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const digest = (error as { digest?: unknown }).digest;
  if (typeof digest === "string" && digest.includes("DYNAMIC_SERVER_USAGE")) {
    return true;
  }
  const message = (error as { message?: string }).message ?? "";
  return message.startsWith("Dynamic server usage");
}

/**
 * Request-scoped cached auth lookup.
 *
 * Wrapping in React `cache()` means the layout + page + any API route in the
 * same request share a single Supabase round-trip (U5). In server components
 * this deduplicates; in API routes it is a harmless no-op.
 */
export const getCurrentUser = cache(async (response?: NextResponse): Promise<CurrentUser | null> => {
  try {
    const result = await getCurrentUserResult(response);
    if (result.status !== "ok") return null;
    return { user: result.user, profile: result.profile, profileIncomplete: false };
  } catch (error) {
    if (isDynamicUsageError(error)) throw error;
    logger.error("Unexpected error in getCurrentUser", error);
    return null;
  }
});

/**
 * Request-scoped cached lookup that returns the full discriminated result.
 * Used by the guard facade to distinguish "not signed in" from transient
 * failures.
 */
export const getCurrentUserResultCached = cache(async (response?: NextResponse): Promise<AuthResult> => {
  try {
    return await getCurrentUserResult(response);
  } catch (error) {
    if (isDynamicUsageError(error)) throw error;
    logger.error("Unexpected error in getCurrentUserResult", error);
    return { status: "profile-error" };
  }
});
