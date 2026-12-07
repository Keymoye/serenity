# Auth Fix Plan — Serenity

Repairs the auth system (login → session → booking) per inspection findings
S1–S5 (security) and U1–U7 (UX/consistency). Optimizes: reusability,
maintainability, error handling, logging, layered architecture, boundaries,
state management, simplicity, performance, security, a11y, testability.

## 1. Target architecture & boundaries

Layers (strict import direction, top → bottom only):

- UI (client): `BookingWizard`, login page, `lib/utils/api.ts` (transport + 401 handling)
- Transport: `app/api/**` — THIN routes: zod validate → auth guard → service call → map error
- Application: `lib/application/*.service.ts` — orchestration; `userId` passed explicitly
- Domain: `lib/domain/**` — zero framework imports
- Infra: `lib/infra/**` — ONLY layer touching Supabase/Upstash

Rules:
- Routes never import `lib/infra/**` directly (only services + auth facade).
- Every route: `try { validate → guard → service } catch → mapErrorToResponse`.
- One error shape app-wide (standard `{ success, error: { code, message } }`).

Single-source primitives (replace duplicates):

| Primitive | Location | Fixes |
|---|---|---|
| `getCurrentUser()` request-cached (React `cache()`) | `lib/infra/supabase/currentUser.ts` | U5 |
| `requireCustomer(mode)` / `requireAdmin(mode)` — `mode: "throw" \| "redirect" \| "null"` | `lib/services/authService.ts` facade | U3 |
| `mapErrorToResponse()` single shape | `lib/utils/errorMapper.ts` | U4 |
| `isSafeRedirectPath()` | `lib/utils/safeRedirect.ts` (new) | S1 |
| `PASSWORD_POLICY` constant (min 8, letter+number) | `lib/domain/validation.ts` (new) | U6 |
| `checkRateLimit()` extended to booking routes | `lib/infra/upstash/ratelimit.ts` | S4 |

## 2. Security fixes

S1 — Open redirect (login page): accept `next` only when `isSafeRedirectPath()`
(starts with `/`, not `//` or `\`). Same rule as OAuth callback.
File: `app/(auth)/auth/login/page.tsx`.

S2 — Slot lock not user-owned: add `locked_by uuid` to `time_slots` (migration),
pass `userId` into `try_lock_slot` (only lock own or expired), verify ownership
in `confirmBooking`. Files: `timeSlot.repo.ts`, `booking.service.ts`, migration.

S3 — OAuth users w/o profile row stuck: in `app/auth/callback/route.ts`, if
`ensureOAuthProfile` fails → redirect to `/auth/setup` (retry page) instead of
proceeding; add one retry in `getCurrentUser` before returning `null`.

S4 — Booking endpoints: add `requireCustomer({ mode: "throw" })` + rate limit
(`booking:<ip>` 20/15min) on lock/confirm. Files: booking API routes.

S5 — CSRF: verify `Origin` header equals host on cookie-authenticated POST
routes (shared helper in `lib/utils/csrf.ts`).

## 3. Frontend / UX fixes

U1 — Dead `refreshSlots`: replace event with direct `loadSlots()` re-call in
`BookingWizard` (simplest, testable); remove `dispatchEvent` calls.

U2 — 401 recovery: in `apiFetch`, on 401 → throw typed `AuthError`; wizard
catches → toast "Session expired" + `router.push("/auth/login?next=" + safePath)`.

U3 — Unify guards: single `requireCustomer` with `mode`; book page uses
`mode: "redirect"` for auth failures, renders error state for transient DB
failures (distinguish `UnauthorizedError` from `InternalError` in service).

U4 — One error mapper: migrate all routes to `mapErrorToResponse()`; update
`apiFetch` to read standard shape; keep `code` in `error.code`.

U5 — Performance: wrap `getCurrentUser()` in React `cache()` so layout + page
+ route share one Supabase round-trip per request.

U6 — Password policy: single `PASSWORD_POLICY` in domain, used by login,
register, reset schemas (min 8 + letter + number).

U7 — Wizard: `setSubmitting(false)` in `finally` of `handleConfirm`.

## 4. Accessibility

- Login page: `aria-describedby` on password error, `aria-live="polite"`
  region for form-level errors, visible focus rings, ≥4.4:1 contrast.
- Wizard: `role="alert"` on SLOT_TAKEN toast, countdown timer announced via
  `aria-live`, buttons `disabled` + `aria-busy` while submitting.

## 5. Logging & error handling

- Structured logs at each guard: `{ route, userId?, reason }` via existing
  `logger` (info on redirect, warn on 401, error on 5xx).
- Never log emails/passwords; mask in login rate-limit logs.
- Service layer: catch domain errors → rethrow unchanged; unknown errors →
  `InternalError` with `cause` preserved; mapper converts to HTTP.

## 6. Testability & test plan (vitest)

- `safeRedirect.test.ts`: `isSafeRedirectPath` unit cases (incl. S1 vectors).
- `errorMapper.test.ts`: every domain error → expected status/code.
- `authService.test.ts`: guard modes (throw/redirect/null) with mocked repos.
- `api.booking.test.ts`: 401 without session, 403 non-customer, rate-limit 429.
- `booking.service.test.ts`: confirm rejects foreign lock (S2), ownership cancel.
- `csrf.test.ts`: missing/foreign Origin → 403.
- Run: `npm run test` then `npm run build` + `check_preview`.

## 7. Execution order (each step = one commit, tests green)

1. `safeRedirect.ts` + fix login page (S1) + tests. ✅ done
2. Unify `requireCustomer`/`requireAdmin` + `cache()` (U3, U5) + tests. ✅ done
3. Single `mapErrorToResponse` + migrate all routes + `apiFetch` (U4) + tests. ✅ done
4. `apiFetch` 401 → `AuthError` + wizard session-expired recovery (U2). ✅ done
5. Fix `refreshSlots` (U1) + `finally` reset (U7). ✅ done
6. CSRF helper + booking route guards + rate limit (S4, S5) + tests. ✅ done
7. `PASSWORD_POLICY` (U6) + tests. ✅ done
8. Slot lock ownership: migration + repo + service (S2) + tests. ✅ done
9. OAuth callback → `/auth/setup` retry page (S3). ✅ done
10. a11y pass on login + wizard; structured logging pass. ✅ done
11. Full: `npm run test`, `npm run build`, preview check. ✅ done

## 8. Out of scope (needs decision)

- Role-based booking restriction (currently any authenticated user can book —
  keep as-is unless product says otherwise).
- Refresh-token strategy (cookie session via Supabase SSR is sufficient now).
