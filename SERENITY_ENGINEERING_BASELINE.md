# SERENITY ENGINEERING BASELINE

> **Purpose:** Authoritative reference for all engineering skills used by AI agents in the Serenity project.
> **Classification:** Every project-specific statement is classified as VERIFIED, INFERRED, PROPOSED, or UNKNOWN with source file references.
> **Last updated:** 2026-03-11 (session audit)
> **Change control:** This document describes existing implementation only. No Serenity source code was modified.

---

## 1. Verified Technology Stack

| Layer | Technology | Version | Evidence |
|-------|-----------|---------|----------|
| Framework | Next.js | 16 | `package.json` dependencies, `next.config.ts` |
| React | React | 19.x | `package.json` |
| CSS | Tailwind CSS | v4 | `app/globals.css` (`@import "tailwindcss"`), `postcss.config.mjs` |
| Language | TypeScript | 5.x | `tsconfig.json`, `package.json` |
| Database | PostgreSQL (via Supabase) | — | `supabase/migrations/`, `lib/infra/supabase/` |
| Auth | Supabase Auth (SSR) | `@supabase/ssr` | `lib/infra/supabase/authClient.ts` |
| DB Client | Supabase JS | `@supabase/supabase-js` | `lib/infra/supabase/*.ts` |
| Validation | Zod | 3.x | `lib/utils/validation.ts`, `lib/domain/validation.ts` |
| Unit Testing | Vitest | — | `vitest.config.ts`, 14 test files / 124 tests |
| Rate Limiting | Upstash Redis + Ratelimit | — | `lib/infra/upstash/ratelimit.ts` |
| Deployment | Vercel | — | `next.config.ts` remotePatterns for Supabase storage |
| Font | Geist / Geist Mono | — | `app/layout.tsx` |
| Package Manager | pnpm | — | `pnpm-lock.yaml`, `pnpm-workspace.yaml` |

**VERIFIED** — All entries confirmed via `package.json`, config files, and source imports.

---

## 2. Actual Project Directory Structure

```
/workspace/
├── app/                          # Next.js App Router
│   ├── (admin)/                  # Admin route group
│   │   ├── admin/                # /admin/* pages
│   │   ├── messages/             # /messages (legacy, collapsed per AGENTS.md Phase C)
│   │   └── layout.tsx
│   ├── (customer)/               # Customer route group
│   ├── (public)/                 # Public route group
│   ├── api/                      # API routes (route handlers)
│   ├── error.tsx, global-error.tsx, not-found.tsx
│   ├── globals.css               # Tailwind v4 @theme + design tokens
│   └── layout.tsx
├── components/
│   ├── ui/                       # Shared design system components
│   │   ├── Button.tsx, Input.tsx, Select.tsx, TextArea.tsx
│   │   ├── Card.tsx, Badge.tsx, Avatar.tsx, Spinner.tsx, Skeleton.tsx
│   │   ├── Toast.tsx, ToastProvider, useFocusTrap.ts
│   │   ├── EmptyState.tsx, ImageUpload.tsx
│   │   └── ...
│   ├── layout/                   # SpaNavbar, SpaFooter, etc.
│   ├── admin/                    # Admin-specific components
│   ├── customer/                 # Customer-specific components
│   └── public/                   # Public-facing components
├── lib/
│   ├── application/              # Service layer (business logic)
│   │   ├── auth.service.ts, booking.service.ts, profile.service.ts
│   │   ├── service.service.ts, siteSettings.service.ts, therapist.service.ts
│   │   ├── admin.service.ts, contact.service.ts, index.ts
│   ├── config/
│   │   └── constants.ts          # All verified configuration constants
│   ├── domain/                   # Domain model (types, errors, branded IDs, validation)
│   │   ├── brand.ts, errors.ts, validation.ts, *.types.ts, index.ts
│   ├── infra/
│   │   ├── supabase/             # DB clients + repositories
│   │   │   ├── authClient.ts, dataClient.ts, adminClient.ts, userClient.ts
│   │   │   ├── currentUser.ts
│   │   │   ├── auth.repo.ts, booking.repo.ts, profile.repo.ts
│   │   │   ├── service.repo.ts, therapist.repo.ts, timeSlot.repo.ts
│   │   │   ├── siteSettings.repo.ts, storage.repo.ts, message.repo.ts
│   │   │   └── schedule.repo.ts
│   │   └── upstash/
│   │       └── ratelimit.ts      # Rate limiting
│   ├── services/
│   │   └── authService.ts        # Auth guard functions (requireCurrentUser, requireAdmin, etc.)
│   └── utils/
│       ├── format.ts             # Date/time formatting (Intl, en-GB locale)
│       ├── validation.ts         # Zod schemas
│       ├── logger.ts             # Structured logger
│       └── dateUtils.ts          # Delegates to format.ts
├── supabase/
│   └── migrations/               # 4 SQL migration files
├── tests/                        # Vitest test files (14 files, 124 tests)
├── proxy.ts                      # Next.js 16 session gate (renamed from middleware.ts)
├── AGENTS.md                     # Project notes (design system decisions, etc.)
└── docs/FRONTEND_AUDIT.md        # Frontend audit (phases A-D)
```

**VERIFIED** — Confirmed via `list_files` recursive and AGENTS.md.

---

## 3. Frontend Architecture

- **Routing:** Next.js App Router with route groups `(admin)`, `(customer)`, `(public)`.
- **Rendering:** React Server Components (RSC) by default; client components via `"use client"`.
- **State:** React Server Components for data fetching; client-side state via React hooks.
- **Design System:** Tailwind v4 via `@import "tailwindcss"` in `app/globals.css`. JS `tailwind.config.ts` is NOT loaded.
- **Design Tokens:** `@theme` block in `globals.css` defines brand/spa/accent/success/danger colors + fonts (`font-display`) + radius scale + spacing scale + content-width scale.
- **Shared Components:** `Button`, `Input`, `Select`, `TextArea` (all in `components/ui/`) carry focus rings + ARIA.
- **Focus Trap:** `components/ui/useFocusTrap.ts` provides Tab trapping, Escape handling, focus restore.
- **Dialogs:** Must use `role="dialog"` + `aria-modal="true"` + `aria-label` on close buttons.
- **Motion:** `motion-reduce:animate-none` on animated elements (Spinner, Skeleton, etc.).
- **Image Optimization:** `next.config.ts` defines `images.remotePatterns` for Supabase storage. **No `next/image` imports found in codebase** — images use standard `<img>` or Supabase storage URLs directly.
- **Date/Time Locale:** `en-GB` via `Intl` in `lib/utils/format.ts`; `lib/utils/dateUtils.ts` delegates to it.

**VERIFIED** — Confirmed via source files and AGENTS.md.

---

## 4. Backend Architecture

- **API Routes:** Next.js App Router route handlers under `app/api/` (directory structure not fully enumerated here; tests reference `app/api/admin/*` and `app/api/*`).
- **Service Layer:** `lib/application/*.service.ts` — business logic with dependency injection (`createDefaultDeps()`, repository interfaces).
- **Repository Layer:** `lib/infra/supabase/*.repo.ts` — data access with factory functions (`createXRepository()`).
- **Domain Layer:** `lib/domain/` — types, branded IDs, errors, validation, business rules.
- **Authentication Guards:** `lib/services/authService.ts` — `getCurrentUser`, `requireCurrentUser`, `requireCustomer`, `requireAdmin`, `isAdminUser`.
- **Rate Limiting:** `lib/infra/upstash/ratelimit.ts` — `authRatelimit`, `bookingRatelimit`, `checkRateLimit()`.
- **Proxy (Session Gate):** `proxy.ts` — checks session existence and redirects unauthenticated users. Does NOT enforce roles. Role enforcement is server-side in `requireAdmin`/`requireCustomer`.

**VERIFIED** — Confirmed via source files and AGENTS.md.

---

## 5. Database Schema

### Tables (INFERRED from migrations and repository code)

| Table | Evidence | Key Columns |
|-------|----------|-------------|
| `profiles` | `lib/infra/supabase/profile.repo.ts`, `currentUser.ts` | `id`, `role`, `email`, `full_name` |
| `services` | `lib/infra/supabase/service.repo.ts`, `service.types.ts` | `id`, `name`, `category`, `duration_minutes`, `price`, `thumbnail_url` |
| `therapists` | `lib/infra/supabase/therapist.repo.ts`, `therapist.types.ts` | `id`, `name`, `title`, `photo_url`, `bio_short`, `is_active` |
| `time_slots` | `lib/infra/supabase/timeSlot.repo.ts`, `timeSlot.types.ts` | `id`, `therapist_id`, `start_time`, `end_time`, `is_available`, `locked_until`, `locked_by` |
| `bookings` | `lib/infra/supabase/booking.repo.ts`, `booking.types.ts` | `id`, `reference_code`, `status`, `service_id`, `therapist_id`, `time_slot_id`, `profile_id`, `created_at` |
| `service_images` | `lib/utils/validation.ts` (`serviceImageAddSchema`) | `id`, `service_id`, `url`, `position` |
| `site_settings` | `lib/infra/supabase/siteSettings.repo.ts` | Various (not fully enumerated) |
| `messages` | `lib/infra/supabase/message.repo.ts` | Various (not fully enumerated) |
| `uploads` | `lib/utils/validation.ts` (`adminUploadSchema`) | Various (not fully enumerated) |

**INFERRED** — Table and column names derived from repository code and type definitions. Not all columns verified against actual DB schema. Full schema not available (no `supabase/schema.sql` or generated types found).

### Database Constraints & Policies

| Item | Evidence | Status |
|------|----------|--------|
| Slot lock ownership | `20260304000000_add_slot_lock_ownership.sql` adds `locked_by` column | VERIFIED |
| RLS policies | `20260305000000_add_rls_policies.sql` | VERIFIED (file exists) |
| Slot lock grants fix | `20260306000000_fix_slot_lock_grants_and_rls.sql` | VERIFIED (file exists) |
| Customer slot reads fix | `20260307000000_fix_customer_slot_reads.sql` | VERIFIED (file exists) |
| `locked_until` timeout | `LOCK_TIMEOUT_MS = 30 * 1000` (30 seconds) in `lib/config/constants.ts` | VERIFIED |
| Booking status enum | `"confirmed" | "cancelled" | "pending" | "completed" | "no_show"` in `booking.types.ts` | VERIFIED |

**VERIFIED** — Migration files confirmed present. RLS policy content not fully reviewed.

---

## 6. Authentication Architecture

- **Provider:** Supabase Auth (SSR mode via `@supabase/ssr`).
- **Clients:**
  - `getSupabaseServerAuthClient()` — server-side auth client (cookie-based session).
  - `getSupabaseUserClient()` — user-scoped client (RLS-enforced).
  - `getSupabaseAdminClient()` — service-role client (bypasses RLS).
  - `getSupabaseDataClient()` — data client (cookie-based).
- **Session Management:** Cookie-based via `@supabase/ssr` `createServerClient`.
- **Current User Resolution:** `getCurrentUser()` in `lib/infra/supabase/currentUser.ts` — cached via React `cache()`.
- **Role Enforcement:** Server-side only via `requireAdmin()` / `requireCustomer()` in `lib/services/authService.ts`. Proxy (`proxy.ts`) is a session gate only — does NOT enforce roles.
- **Roles:** `"customer"` and `"admin"` (defined in `lib/config/constants.ts` as `CUSTOMER_ROLE` and `ADMIN_ROLE`).
- **Password Policy:** `MIN_PASSWORD_LENGTH = 8` (in `lib/config/constants.ts`); `validatePassword()` in `lib/domain/validation.ts`.
- **Auth Service Functions:** `login`, `register`, `requestPasswordReset`, `updatePassword`, `confirmPasswordRecovery`, `logout`, `sendMagicLink`, `ensureOAuthProfile` (in `lib/application/auth.service.ts`).
- **Auth Guards:** `requireCurrentUser`, `requireCustomer`, `requireAdmin`, `isAdminUser`, `getCurrentUser` (in `lib/services/authService.ts`).

**VERIFIED** — Confirmed via source files.

---

## 7. API Architecture

- **Style:** Next.js App Router route handlers (REST-like).
- **Location:** `app/api/` (directory exists; specific route files not fully enumerated).
- **Authentication:** Route handlers use `getCurrentUser()` / `requireAdmin()` / `requireCustomer()` from `lib/services/authService.ts`.
- **Validation:** Zod schemas in `lib/utils/validation.ts` (14+ schemas for all CRUD operations).
- **Error Handling:** Domain errors (`DomainError`, `ValidationError`, `NotFoundError`, `ConflictError`, `UnauthorizedError`, `ForbiddenError`, `InternalError`) in `lib/domain/errors.ts`.
- **Rate Limiting:** `authRatelimit` (10 req / 15 min) and `bookingRatelimit` (20 req / 15 min) via Upstash Redis.
- **Response Pattern:** JSON responses via `NextResponse.json()`.

**VERIFIED** — Confirmed via test files and source. Specific route file paths are INFERRED from test file names.

---

## 8. Design System and CSS Conventions

- **Tailwind:** v4 via `@import "tailwindcss"` in `app/globals.css`. JS config NOT loaded.
- **Tokens:** `@theme` block defines:
  - Colors: `brand-*` (teal, `#178f88`), `spa-*` (cream, etc.), `accent-*`, `success-*`, `danger-*`
  - Fonts: `font-display` and others
  - Radius: `--radius-sm/md/lg/xl/2xl/full`
  - Spacing: `--spacing-1/2/3/4/5/6/8/10/12/16`
  - Content width: `--max-w-narrow/content/wide`
- **Primary Button:** `bg-sky-600` (per AGENTS.md Phase A)
- **Neutral:** `slate` palette
- **Focus Rings:** `brand-500` (shared Input/Select/TextArea)
- **Muted Text:** `text-slate-500` for body copy (Phase B accessibility fix)
- **Motion:** `motion-reduce:animate-none` on animated elements
- **Dark Mode:** `@media (prefers-color-scheme: dark)` in globals.css

**CONTRADICTION NOTED:** AGENTS.md states primary color is `sky-600`, while `globals.css` `@theme` defines `brand-500: #178f88` (teal). The CSS file is authoritative for token definitions; `sky-600` is a Tailwind default used for Button primary. Both are used in different contexts.

**VERIFIED** — Confirmed via `app/globals.css` and AGENTS.md.

---

## 9. Existing Dependencies

From `package.json` (key dependencies):

| Package | Purpose |
|---------|---------|
| `next` | Framework |
| `react`, `react-dom` | UI |
| `@supabase/supabase-js`, `@supabase/ssr` | Database + Auth |
| `zod` | Validation |
| `@upstash/ratelimit`, `@upstash/redis` | Rate limiting |
| `tailwindcss` (v4) | CSS |
| `vitest` | Testing |
| `typescript` | Type checking |
| `eslint` | Linting |

**No observability packages** (Sentry, Datadog, LogRocket, etc.) found.
**No payment packages** (Stripe, etc.) found.
**No E2E testing packages** (Playwright, Cypress) found.
**No PWA packages** (next-pwa, workbox) found.
**No i18n packages** (next-intl, etc.) found.

**VERIFIED** — Confirmed via `package.json`.

---

## 10. Testing Infrastructure

- **Runner:** Vitest (`vitest.config.ts`)
- **Test Files:** 14 files in `tests/`
- **Total Tests:** 124 (per AGENTS.md)
- **CI Mode:** `CI=1 npm test` (non-watch)
- **Test Types:** Unit tests (domain, services, repos), API route tests, auth tests, CSRF tests, smoke tests
- **Test Helpers:** `tests/setupTests.ts` (2 lines), mock factories in individual test files
- **No E2E tests** found
- **No accessibility tests** found
- **No performance tests** found

**VERIFIED** — Confirmed via `vitest.config.ts` and test file listing.

---

## 11. Configuration Constants (Verified)

All values from `lib/config/constants.ts`:

| Constant | Value | Purpose |
|----------|-------|---------|
| `ADMIN_LIST_LIMIT` | 200 | Admin list pagination |
| `ADMIN_BOOKING_LIMIT` | 500 | Admin booking list |
| `CUSTOMER_BOOKING_LIMIT` | 50 | Customer booking list |
| `ADMIN_ROLE` | `"admin"` | Role identifier |
| `CUSTOMER_ROLE` | `"customer"` | Role identifier |
| `BOOKING_STATUS` | `{ confirmed, cancelled, pending, completed, no_show }` | Booking lifecycle |
| `LOCK_TIMEOUT_MS` | 30000 (30s) | Slot lock duration |
| `LATE_CANCELLATION_HOURS` | 24 | Cancellation policy |
| `MIN_PASSWORD_LENGTH` | 8 | Password minimum |
| `AUTH_RATE_LIMIT_REQUESTS` | 10 | Auth rate limit |
| `AUTH_RATE_LIMIT_WINDOW` | `"15 m"` | Auth rate limit window |
| `BOOKING_RATE_LIMIT_REQUESTS` | 20 | Booking rate limit |
| `BOOKING_RATE_LIMIT_WINDOW` | `"15 m"` | Booking rate limit window |
| `MAX_GALLERY_IMAGES` | 8 | Service gallery limit |
| `CURRENCY_LOCALE` | `"en-KE"` | Kenyan locale |
| `CURRENCY_CODE` | `"KES"` | Kenyan Shilling |

**VERIFIED** — Directly read from `lib/config/constants.ts`.

---

## 12. Deployment Architecture

- **Platform:** Vercel (INFERRED from `next.config.ts` remotePatterns and AGENTS.md)
- **Build:** `npm run build` (Next.js production build)
- **Dev Server:** `npm run dev` (Next.js + Turbopack on http://127.0.0.1:3000)
- **Environment Variables:** Referenced via `process.env.NEXT_PUBLIC_SUPABASE_URL` and others (not fully enumerated)
- **No CI/CD configuration files** found in repository (no `.github/workflows/`, no `vercel.json`)

**INFERRED** — Vercel deployment inferred from config. CI/CD pipeline not verified.

---

## 13. Existing Architectural Decisions

1. **Next.js 16 Proxy:** Session gate renamed from `middleware.ts` to `proxy.ts` (Next.js 16 convention). Role enforcement is server-side only. (AGENTS.md)
2. **Tailwind v4:** CSS-first configuration via `@theme` in `globals.css`. JS config not loaded. (AGENTS.md)
3. **Design System Tokens:** Brand (teal), spa (cream), accent, success, danger color scales + radius/spacing/content-width scales. (AGENTS.md Phase B)
4. **Branded Domain Types:** `ServiceId`, `TherapistId`, `TimeSlotId`, `BookingId`, `ProfileId` as branded strings. (`lib/domain/brand.ts`)
5. **Repository Pattern:** Data access via factory functions (`createXRepository()`) with interfaces. (`lib/infra/supabase/*.repo.ts`)
6. **Service Layer:** Business logic via factory functions (`createDefaultDeps()`) with dependency injection. (`lib/application/*.service.ts`)
7. **Domain Errors:** Typed error classes for all domain failure modes. (`lib/domain/errors.ts`)
8. **Slot Lock Ownership:** `locked_by` column prevents one user from confirming another's lock. (`20260304000000_add_slot_lock_ownership.sql`)
9. **Atomic Schedule Edit:** Single PUT updates time slot in place instead of DELETE+POST. (AGENTS.md Phase D)
10. **Date/Time Single Source:** `format.ts` is canonical; `dateUtils.ts` delegates. (AGENTS.md Phase B)

**VERIFIED** — Confirmed via source files and AGENTS.md.

---

## 14. Known Limitations

1. **No payment integration** — `CURRENCY_CODE = 'KES'` exists but no payment provider or transaction logic.
2. **No E2E testing** — Only Vitest unit/integration tests.
3. **No observability** — No APM, error tracking, or RUM instrumentation.
4. **No PWA** — No service worker, manifest, or offline support.
5. **No i18n** — Single locale (`en-GB` for dates, `en-KE` for currency).
6. **No accessibility audit tooling** — Manual a11y practices only.
7. **No feature flags** — No gradual rollout mechanism.
8. **No message queue / distributed systems** — Monolithic Next.js app.
9. **No CI/CD config** — No GitHub Actions or Vercel config files in repo.
10. **No database seed scripts** — No seed data or migration rollback procedures.

**VERIFIED** — Confirmed via absence of relevant files/packages.

---

## 15. Unresolved Questions

1. **Primary color contradiction:** AGENTS.md says `sky-600`; `globals.css` defines `brand-500: #178f88` (teal). Which is the intended primary? Both are used in different contexts. (UNKNOWN — needs user clarification)
2. **Full database schema:** No `schema.sql` or generated types file found. Table/column details are INFERRED from repository code. (UNKNOWN)
3. **API route structure:** `app/api/` directory exists but full route listing not enumerated. (INFERRED from test file names)
4. **Environment variables:** Full list not documented. Only `NEXT_PUBLIC_SUPABASE_URL` confirmed. (UNKNOWN)
5. **Deployment pipeline:** Vercel inferred but no config files found. (INFERRED)
6. **`next/image` usage:** `next.config.ts` configures remotePatterns but no `next/image` imports found in codebase. Whether this is intentional or an oversight is unclear. (UNKNOWN)

---

## Classification Legend

| Classification | Definition |
|---------------|------------|
| **VERIFIED** | Directly confirmed in repository source code, config, or migration files. |
| **INFERRED** | Supported by evidence (test files, type definitions, imports) but not conclusively established. |
| **PROPOSED** | Recommended future architecture — not currently implemented. |
| **UNKNOWN** | Insufficient evidence to determine. |

---

## Source File References

| Fact | Source File |
|------|-------------|
| Technology stack | `package.json`, `tsconfig.json`, `postcss.config.mjs` |
| Directory structure | `list_files` recursive, AGENTS.md |
| Frontend architecture | `app/globals.css`, `app/layout.tsx`, `components/ui/*` |
| Backend architecture | `lib/application/*.service.ts`, `lib/infra/supabase/*.repo.ts`, `proxy.ts` |
| Database schema | `supabase/migrations/*.sql`, `lib/domain/*.types.ts`, `lib/infra/supabase/*.repo.ts` |
| Auth architecture | `lib/infra/supabase/authClient.ts`, `currentUser.ts`, `lib/services/authService.ts` |
| API architecture | `lib/utils/validation.ts`, `lib/domain/errors.ts`, `tests/api.*.test.ts` |
| Design system | `app/globals.css`, AGENTS.md (Phases A-D) |
| Dependencies | `package.json`, `pnpm-lock.yaml` |
| Testing | `vitest.config.ts`, `tests/*.test.ts` |
| Configuration constants | `lib/config/constants.ts` |
| Deployment | `next.config.ts`, AGENTS.md |
| Architectural decisions | AGENTS.md, source files |
| Known limitations | Absence of relevant files/packages |
| Unresolved questions | Contradictions and gaps identified during audit |

---

*This document is the single source of truth for Serenity's engineering baseline. All skills must reference this document for project-specific facts. No proposed architecture is presented as existing implementation.*
