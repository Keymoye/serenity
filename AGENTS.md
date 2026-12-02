# Serenity — project notes

## How to run
- Dev: `npm run dev` (Next.js + Turbopack on http://127.0.0.1:3000)
- Build: `npm run build` · Typecheck: `npm run typecheck` (`tsc --noEmit`) · Tests: `CI=1 npm test` (vitest, 14 files / 124 tests)
- **Next.js 16 proxy**: the session gate is `proxy.ts` (renamed from `middleware.ts` — Next 16 deprecated the middleware convention). It is a cheap session gate only; role enforcement is server-side in `requireAdmin`/`requireCustomer` (`lib/services/authService.ts`). Never move role checks into the proxy.

## Design system (Phase A of docs/FRONTEND_AUDIT.md, implemented)
- Tailwind v4 is loaded via `@import "tailwindcss"` in `app/globals.css`; the JS `tailwind.config.ts` is NOT loaded. Custom tokens live in a `@theme` block in `app/globals.css` (brand/spa/accent/success/danger colors + fonts incl. `font-display`). Acceptance: `.bg-brand-500`, `.bg-spa-cream`, `.font-display` are present in built CSS.
- Unified primary = `sky-600`, neutral = `slate`. `Button` primary is now `bg-sky-600`; shared `Input`/`Select`/`TextArea` focus rings use `brand-500`.
- Route new controls through shared `Button`/`Input`/`Select`/`TextArea` — they carry focus rings + ARIA; inline controls are the main a11y/inconsistency source.
- Dialogs/drawers: `components/ui/useFocusTrap.ts` provides Tab trapping, Escape handling, and focus restore. Apply `role="dialog"` + `aria-modal="true"` + `aria-label` on close buttons to any new dialog/drawer.

## Design system (Phase B of docs/FRONTEND_AUDIT.md, implemented)
- Radius scale wired into `@theme`: `--radius-sm/md/lg/xl/2xl/full` (maps to `rounded-*`). Content-width scale: `--max-w-narrow/content/wide` (maps to `max-w-*`). Present in built CSS.
- Muted-text contrast (F-014): `text-slate-400` → `text-slate-500` on body copy in admin empty states (therapists/services/bookings) and `ServiceCard` "No image" placeholder. `slate-400` kept only for decorative icons (e.g. AdminSidebar close X).
- `motion-reduce` (F-020): `motion-reduce:animate-none` added to `Spinner` (`animate-spin`), `Skeleton`/`SkeletonRow` (`animate-pulse`), and `ServiceForm` gallery loader (`animate-pulse`).
- Date/time locale (F-021): `formatDate`/`formatDateTime`/`formatTime` added to `lib/utils/format.ts` using `Intl` with `DATE_LOCALE = "en-GB"`; `lib/utils/dateUtils.ts` (`formatAppointmentDate`/`formatAppointmentTime`) now delegates to them — single source of truth.

## Design system (Phase C of docs/FRONTEND_AUDIT.md, implemented)
- Dead code removed (F-009): 11 unused components (`BookingRow`, `ScheduleViewer`, `TherapistsList`, `TimeSlotForm`, `AdminBreadcrumb`, `TimeSlotGrid`, `StepIndicator`, `PriceTag`, `RatingStars`, `DatePicker`, `ErrorBoundary`) plus duplicate `app/(customer)/profile/ProfileForm.tsx`.
- Duplicate messages route collapsed (F-010): removed `app/(admin)/messages/page.tsx` (legacy `/messages`); canonical is `app/(admin)/admin/messages/page.tsx` (`/admin/messages`).
- Orphaned therapist detail removed (F-011): `app/(public)/therapists/[id]/page.tsx` deleted (unlinked; no therapist list API to power an index).
- Card default `role="region"` removed (F-018) — `role` now optional/undefined by default in `components/ui/Card.tsx`.
- Badge `role="status"` removed (F-019) — badges are no longer announced as live regions; `aria-label` retained.

## Design system (Phase D of docs/FRONTEND_AUDIT.md, implemented)
- Therapist Activate/Deactivate now calls `PUT /api/admin/therapists` with `{ id, is_active }` and re-fetches; button disabled while pending (F-015 functional).
- Schedule Edit is atomic: single `PUT /api/admin/time-slots` updates in place (new `updateTimeSlotAdmin` + repo method) instead of DELETE-then-POST. (F-015 functional).
- Admin tables (bookings, therapists, services, schedule) now render a stacked card list below `md` breakpoint (`md:hidden`) while keeping the table for `md+` (`hidden md:block`). (F-015).
- Admin time-slot API gained `PUT` endpoint for in-place edits.

## Phase E of docs/FRONTEND_AUDIT.md (implemented)
- Root layout is no longer `force-dynamic` (F-008): `app/layout.tsx` renders `<Suspense fallback={<SpaNavbar current={null} />}><CurrentUserNav /></Suspense>`; the async `components/layout/CurrentUserNav.tsx` resolves the session via `requireCurrentUser({ route: "layout" })` (never throws/redirects). Note: routes still show as dynamic (ƒ) because the navbar reads cookies and pages query the DB — the win is streaming + isolated auth, not static HTML.
- Anonymous visitors no longer log errors (F-008b): `lib/infra/supabase/currentUser.ts` detects missing-session errors (`AuthSessionMissingError`, or message containing "session"/"not authenticated"/"jwt") and returns `no-user` quietly; real failures still `logger.error`.
- `useSearchParams()` must be wrapped in `<Suspense>` — `/auth/setup` and `/auth/login` do this. Forgetting it breaks `npm run build` with a prerender error now that the root layout is static.
- Map iframe has a title (F-013): `components/MapEmbed.tsx` sets `title={\`Map showing ${address}\`}`.
- Supabase browser client is a module-level lazy singleton via `useMemo` (F-022) in `components/auth/OAuthButtons.tsx`; its `stone-*` classes were switched to `slate-*`.
- Login uses SPA navigation (F-023): `router.push(redirectPath)` + `router.refresh()` instead of `window.location.href`.

## Auth diagnosis (session persistence)
- **Fixed**: `middleware.ts` now passes `res` to `getSupabaseServerAuthClient(res)` so Supabase token refreshes are written to the response cookies. Previously the client was created without a response, so refreshed tokens never reached the browser and the next request carried a stale token → redirect to login.
- **Fixed**: `lib/infra/upstash/ratelimit.ts` `checkRateLimit()` now wraps `limiter.limit()` in try/catch and degrades to "allowed" on Redis/network failure. Previously a DNS failure (e.g. `ENOTFOUND` for the Upstash host) crashed auth endpoints with 500.
- **External**: Supabase project has hit its email send rate limit (`429 over_email_send_rate_limit`). This blocks magic-link, register, and reset-password email delivery. Fix: configure custom SMTP (Resend) in Supabase Dashboard → Authentication → SMTP Settings, or wait for the limit to reset.
- **Fixed**: OAuth callback `AuthPKCECodeVerifierMissingError` — root cause was a hostname mismatch: `NEXT_PUBLIC_APP_URL=http://localhost:3000` in `.env.local` while the dev server binds to `http://127.0.0.1:3000`. The PKCE verifier cookie is host-scoped, so it was written on `127.0.0.1` during initiation but never sent to the callback on `localhost`. Fixed by setting `NEXT_PUBLIC_APP_URL=http://127.0.0.1:3000` in `.env.local` and passing `response` to `getSupabaseServerAuthClient(response)` in `app/auth/callback/route.ts` so session cookies are explicitly propagated onto the redirect response (mirrors `/api/auth/login`).
- **Fixed**: Booking redirect to `/auth/login` for authenticated users without a profile row — `lib/services/authService.ts` `resolveGuard()` now treats `status === "no-profile"` as a profile gap (not an authentication failure): redirect mode sends to `/auth/setup` instead of `/auth/login`; throw mode raises `ForbiddenError` (403) instead of `UnauthorizedError` (401). `components/booking/useBookingWizard.ts` `handleAuthError()` distinguishes 401 (`/auth/login`) from 403/PROFILE_MISSING (`/auth/setup`). Updated `tests/authService.test.ts` accordingly (added "no-profile → /auth/setup" redirect test, changed S3 case to expect `ForbiddenError`).
- **Fixed**: Booking session persistence — `middleware.ts` matcher now includes `/api/booking/:path*`. Previously the matcher only covered `/dashboard/:path*`, `/profile/:path*`, `/book/:path*`, `/admin/:path*`, so booking API routes (`/api/booking/availability`, `/api/booking/lock`, `/api/booking/confirm`) bypassed middleware entirely and never got the token refresh via `getSession()`. When the access token expired mid-booking, the API route's `getUser()` failed with `AuthInvalidJwtError`. Adding `/api/booking/:path*` ensures every booking API call passes through the refresh path, mirroring the login/dashboard flow.
- **Env**: `.env.local` has `UPSTASH_REDIS_REST_URL` (3 duplicate lines) but no `UPSTASH_REDIS_REST_TOKEN` — the Upstash client is constructed with `undefined` token and fails DNS lookup. Add the token or remove the URL to disable rate limiting.

## Pitfalls
- Never `rm -rf .next` (or run `npm run build`) while `npm run dev` is running: Turbopack's dev cache in `.next/dev` gets corrupted and every route except `/` starts returning 404 while still looking "fine" in `check_preview`. Fix: stop the dev server, delete `.next`, restart the dev server.
- Tailwind v4 theme keys must be `--max-width-*` (not `--max-w-*`) to generate `max-w-*` utilities; `--max-w-*` silently produces nothing.

## Phase F of docs/FRONTEND_AUDIT.md (implemented)
- Register uses shared redirect guard (F-012): `app/(auth)/auth/register/page.tsx` now calls `resolveSafeRedirectPath(params.get("next"))` from `@/lib/utils/safeRedirect`, matching login (blocks `//evil.com`, `\evil.com`, control-char smuggling).
- Content-width scale applied (F-017): `--max-w-narrow/content/wide` tokens (640/960/1280px) now actually used. Page shells (`layout.tsx <main>`, `SectionWrapper`, `PageHero`, `SpaNavbar`, `SpaFooter`) use `max-w-wide`; content pages (profile, book, dashboard + loading, admin settings) use `max-w-content`. Component-level widths (`max-w-md/lg/xl`, dialogs, toasts, calendar) unchanged.

## MVP hardening: booking status (completed / no_show)
- `BookingStatus` type (`lib/domain/booking.types.ts`) extended: `"confirmed" | "cancelled" | "pending" | "completed" | "no_show"`.
- `BOOKING_STATUS` constant (`lib/config/constants.ts`) gained `COMPLETED` and `NO_SHOW`.
- `adminBookingStatusSchema` (`lib/utils/validation.ts`) status enum includes `completed` and `no_show`.
- `Badge` (`components/ui/Badge.tsx`) accepts `completed` (slate-700) and `no_show` (slate-500) statuses.
- Admin bookings page (`app/(admin)/admin/bookings/page.tsx`) status filter + status update selects (desktop table + mobile cards) offer all 5 statuses.
- Concurrency test added (`tests/booking.service.test.ts`): parallel `confirmBooking` calls for the same slot result in exactly one booking (NFR-082).
- Verified: `CI=1 npm test` (115 passed), `npm run typecheck`, `npm run build` all green.

## Auth security fixes (applied)

- **V-01 Fixed — Logout clears browser session cookies**: `lib/infra/supabase/auth.repo.ts` `signOut()` now accepts `response?: NextResponse` and passes it to `getSupabaseServerAuthClient(response)` so `setAll` writes `Set-Cookie` clearing headers via `response.cookies.set()`. `lib/application/auth.service.ts` `logout()` accepts and forwards `response`. `app/api/auth/logout/route.ts` creates `NextResponse.redirect()` before calling `logout(undefined, response)` and returns that same response so clearing cookies reach the browser.
- **V-02 Fixed — CSRF on all state-changing auth routes**: Added `verifyCsrfOrigin(origin, referer, host)` check to POST `/api/auth/login`, `/api/auth/logout`, `/api/auth/register`, `/api/auth/reset-password`, `/api/auth/reset-password/confirm`, `/api/auth/setup`, `/api/auth/magic-link`. Missing/mismatched Origin/Referer returns 403.
- **V-03 Fixed — Token refresh cookie propagation outside middleware matcher**: `lib/infra/supabase/currentUser.ts` `getCurrentUserResult()` and both `cache()` wrappers accept optional `response?: NextResponse` and forward it to `getSupabaseServerAuthClient(response)`. `lib/services/authService.ts` `resolveGuard()`, `requireCustomer()`, `requireAdmin()` accept and forward `response`. All API routes using these guards (`/api/booking/confirm`, `/api/booking/lock`, `/api/profile`, `/api/profile/password`, `/api/profile/upload`, `/api/admin/bookings`, `/api/admin/messages`, `/api/admin/services`, `/api/admin/services/[id]/images`, `/api/admin/settings`, `/api/admin/time-slots`, `/api/admin/upload`, `/api/auth/setup`) create `NextResponse.next()` before the guard call and copy `response.headers` (including `Set-Cookie`) onto the final `NextResponse.json()` so refreshed session cookies reach the browser.

## Auth consistency fixes (applied)

- **RC-1 Fixed — Navbar/protected layout disagreement for users**: `lib/infra/supabase/currentUser.ts` `CurrentUser` interface now has `profile: AppProfile | null` and `profileIncomplete: boolean`. `AuthResult` `no-profile` variant includes `user: User`. `lib/services/authService.ts` `resolveGuard()` "null" mode returns `{ user, profile: null, profileIncomplete: true }` for `no-profile` instead of `null`. Protected "redirect"/"throw" modes still route `no-profile` to `/auth/setup`. Navbar and protected layouts now agree: both know the user is authenticated but needs profile setup.
- **RC-2 Fixed — Navbar not reactive to auth state changes (within architectural constraints)**: No server/client component boundary is introduced. `CurrentUserNav` remains a Server Component rendering `SpaNavbar` directly. Cross-tab sign-in/sign-out is handled by existing `CrossTabAuthSync` client component in `app/layout.tsx` (full page refresh via `router.refresh()` / `router.push()`). `broadcastSignIn()` on login/magic-link notifies other tabs to refresh. Within the same tab, the navbar reflects the server-resolved session at render time and updates on navigation or refresh.
- **RC-4 Fixed — Cross-tab sync missed the originating tab**: `lib/utils/authSync.ts` now maintains a `localListeners` set. `broadcastSignOut()`/` `broadcastSignIn()` notify local listeners directly (storage events don't fire in the writing tab). `subscribeToAuthSync()` registers handlers and cleans up on unsubscribe.
- **RC-4 related — Other tabs not notified on login**: `app/(auth)/auth/login/page.tsx` calls `broadcastSignIn()` after successful password and magic link submission so other tabs refresh server components and show authenticated UI.
- **SpaNavbar** handles `profile: null` with `profileIncomplete` flag — shows "Complete your profile" nudge instead of fabricated customer links.
- **RC-5 Fixed — OAuth callback host mismatch drops session cookie**: `app/auth/callback/route.ts` now derives the redirect `origin` from the request `Host` header instead of `request.url`. Next.js normalizes `request.url` (`127.0.0.1` -> `localhost`), which flipped the redirect `Location` host while the Supabase SSR session cookie (host-only for the actual connection host) was set on the `127.0.0.1` response. The browser then navigated to `localhost`, dropped the cookie, and middleware logged `AuthSessionMissingError`. `middleware.ts` likewise preserves the actual `Host` header on `req.nextUrl` before redirecting so redirects never flip hosts. `NEXT_PUBLIC_APP_URL` must match the host users actually connect to (`http://127.0.0.1:3000` in dev).
- **Verified**: `CI=1 npm test` (115 passed), `npm run typecheck`, `npm run build` all green. Callback redirect `Location` now stays on `127.0.0.1:3000` instead of flipping to `localhost:3000`.

## Product requirements pack (docs/product/)
- 13 documents (00–12): feature catalogue, functional/non-functional requirements, roles matrix, business rules, journeys, MVP scope, prioritization matrix, roadmap, dependency map, risks/assumptions, acceptance criteria.
- No application code in this pack; it is the input to PRD/architecture/DB/API/UI design. Feature IDs FR-001–FR-138, rules BR-001–BR-096.
- MVP scope: 34 features (~31 already built); payments, rooms, staff logins and reporting are postponed to Phases 2–4.
