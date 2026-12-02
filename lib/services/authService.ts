import { redirect } from "next/navigation";
import type { NextResponse } from "next/server";
import {
  ForbiddenError,
  InternalError,
  UnauthorizedError,
} from "@/lib/domain/errors";
import {
  getCurrentUser as getServerCurrentUser,
  getCurrentUserResultCached,
  type CurrentUser,
} from "@/lib/infra/supabase/currentUser";
import { logger } from "@/lib/utils/logger";

/**
 * Single auth guard facade (U3/U5).
 *
 * Every server component and API route uses these guards — never the infra
 * layer directly. The underlying lookup is request-cached in infra, so the
 * root layout, a page, and any route in the same request share one
 * Supabase round-trip.
 *
 * Guard modes:
 * - "throw"    → throws UnauthorizedError (401) / ForbiddenError (403) /
 *                InternalError (transient DB failure). Use in API routes.
 * - "redirect" → next/navigation redirect(). Use in server components.
 * - "null"     → returns null. Use in optional contexts (navbar, footer).
 */

export type { CurrentUser };
export type { AppRole, AppProfile } from "@/lib/infra/supabase/currentUser";

/** Request-cached auth lookup (shared by layout + page + routes). */
export const getCurrentUser = getServerCurrentUser;

export type GuardMode = "throw" | "redirect" | "null";

export interface GuardOptions {
  /** How to react when the user is missing/unauthorized. */
  mode?: GuardMode;
  /** Target for unauthenticated users (mode: "redirect"). Default "/auth/login". */
  redirectTo?: string;
  /** Target for authenticated-but-wrong-role users (mode: "redirect"). Default "/dashboard". */
  deniedTo?: string;
  /** Label used in structured logs. */
  route?: string;
}

/** Modes available to the strict guards (they never return null). */
export type RequireMode = "throw" | "redirect";

export interface RequireOptions {
  mode?: RequireMode;
  redirectTo?: string;
  deniedTo?: string;
  route?: string;
}

const DEFAULT_LOGIN_PATH = "/auth/login";
const DEFAULT_DENIED_PATH = "/dashboard";
const TRANSIENT_AUTH_MESSAGE =
  "We couldn't verify your session. Please try again.";

/**
 * Core guard resolution. Distinguishes:
 * - not signed in            → 401 / redirect / null
 * - signed in, wrong role    → 403 / redirect / null
 * - signed in, no profile    → treated as not signed in (S3 case)
 * - transient DB failure     → 500 / error boundary / null
 */
async function resolveGuard(
  role: "any" | "customer" | "admin",
  options: GuardOptions,
  response?: NextResponse,
): Promise<CurrentUser | null> {
  const { mode = "throw", route = "unknown" } = options;
  const result = await getCurrentUserResultCached(response);

  // Signed in with a profile row.
  if (result.status === "ok") {
    const current: CurrentUser = {
      user: result.user,
      profile: result.profile,
      profileIncomplete: false,
    };

    // Role check (customer guard accepts any authenticated user — role-based
    // booking restriction is out of scope for this pass).
    if (role === "admin" && result.profile.role !== "admin") {
      if (mode === "null") return null;
      if (mode === "redirect") {
        logger.info("Non-admin user redirected away from admin area", {
          route,
          role: result.profile.role,
        });
        redirect(options.deniedTo ?? DEFAULT_DENIED_PATH);
      }
      logger.warn("Non-admin attempted admin access", {
        route,
        userId: result.user.id,
        role: result.profile.role,
      });
      throw new ForbiddenError();
    }

    return current;
  }

  // Signed in but the profile row is missing (S3 case) — profile gap, not an
  // authentication failure. In "null" mode (navbar/footer) we return the user
  // with profileIncomplete=true so the navbar can show authenticated UI with a
  // "complete your profile" nudge instead of fabricating a customer profile.
  // In "redirect"/"throw" modes we still route to /auth/setup.
  if (result.status === "no-profile") {
    logger.warn("Authenticated user without profile row", { route });
    if (mode === "null") {
      return {
        user: result.user,
        profile: null,
        profileIncomplete: true,
      };
    }
    if (mode === "redirect") {
      redirect(options.redirectTo ?? "/auth/setup");
    }
    logger.warn("Profile missing for authenticated user", { route });
    throw new ForbiddenError("PROFILE_MISSING", "Please complete your profile before booking.");
  }

  if (result.status === "profile-error") {
    // Transient failure (Supabase profile query errored).
    logger.error("Transient auth failure", undefined, { route });
    if (mode === "null") return null;
    throw new InternalError("AUTH_CHECK_FAILED", TRANSIENT_AUTH_MESSAGE);
  }

  // Not signed in at all.
  logger.info("Unauthenticated access", { route });

  if (mode === "null") return null;
  if (mode === "redirect") {
    redirect(options.redirectTo ?? DEFAULT_LOGIN_PATH);
  }
  logger.warn("Unauthorized access attempt", { route });
  throw new UnauthorizedError();
}

/**
 * Optional auth context (navbar, footer). Never throws, never redirects.
 * Returns null when not signed in or on transient failure.
 */
export async function requireCurrentUser(
  options?: GuardOptions,
): Promise<CurrentUser | null> {
  return resolveGuard("any", { mode: "null", ...options });
}

/**
 * Strict customer guard. Any authenticated user passes (admins included —
 * keeps current behaviour; role-based restriction is out of scope).
 */
export async function requireCustomer(
  options?: RequireOptions,
  response?: NextResponse,
): Promise<CurrentUser> {
  return (await resolveGuard("customer", { mode: "throw", ...options }, response)) as CurrentUser;
}

/**
 * Strict admin guard. Requires session + profile.role === "admin".
 */
export async function requireAdmin(
  options?: RequireOptions,
  response?: NextResponse,
): Promise<CurrentUser> {
  return (await resolveGuard("admin", { mode: "throw", ...options }, response)) as CurrentUser;
}

/** Convenience: is the current user an admin? (never throws) */
export async function isAdminUser(): Promise<boolean> {
  const current = await requireCurrentUser();
  return current?.profile?.role === "admin";
}
