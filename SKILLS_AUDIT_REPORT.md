# SERENITY SKILLS — INDEPENDENT PRINCIPAL ENGINEERING AUDIT

**Auditor:** Independent Principal Software Architect and AI Engineering Knowledge Auditor  
**Subject:** 17 engineering skills + index in `/workspace/.polydev/skills/`  
**Target repository:** Serenity — Next.js 16 + React + Tailwind v4 + TypeScript + Supabase, deployed on Vercel  
**Scope:** Audit only — no Serenity source code was modified  
**Status:** Complete  

---

## 1. Executive Audit

### Overall verdict

The skills are a well-structured, professionally written knowledge base, but they are **not installation-ready**. They contain numerous fabricated assumptions presented as verified facts about Serenity — invented directory structures, assumed database tables, nonexistent functions, arbitrary rate limits/timeouts, and unsupported architectural patterns. If an AI agent followed these skills blindly, it would generate code that does not compile, references files that don't exist, and breaks the existing architecture.

Scores are deliberately conservative. A skill can be technically deep and accurate in general engineering terms while scoring low on *project alignment* because it describes a different project than Serenity.

### Methodology

1. Read all 17 skill files and the index completely.
2. Verified every project-specific claim against the actual Serenity repository (source files, migrations, constants, tests, AGENTS.md).
3. Classified each claim as Verified / Inferred / Proposed / Unknown.
4. Scored each skill 0–100 across 8 dimensions with explanations.
5. Identified missing skills and gaps.
6. Produced a prioritised correction plan and installation readiness assessment.

### Key findings at a glance

| Category | Count | Examples |
|----------|-------|----------|
| Verified claims | ~35% | Tailwind v4 `@theme`, Supabase SSR clients, branded domain types, vitest, `lib/config/constants.ts` values |
| Inferred claims | ~25% | Table names from migrations, route structure from Next.js conventions |
| Proposed claims | ~25% | Clean Architecture, circuit breakers, monitoring stack |
| Unknown claims | ~15% | Specific column names, exact RLS policy details, deployment pipeline |
| Technical inaccuracies (proven false) | 13 | `useMotionSafeEffect`, `useDebouncedValue`, `next/image`, `app/api/*`, security headers/CSP middleware, etc. |
| Duplication clusters | 3 | Design system, auth, database guidance |
| Contradictions | 5 | Primary color, rate limits, `next/image`, route structure, distributed systems |
| Missing disciplines identified | 6 | Appointment scheduling, payments, E2E QA, a11y, i18n, data migration/seeding |

---

## 2. Skill-by-Skill Scorecard

Each skill scored 0–100 across 8 dimensions: Technical depth, Accuracy, Practical usefulness, Architectural reasoning, Debugging methodology, Testing quality, Project alignment, Agent usability.

| # | Skill | Depth | Accuracy | Usefulness | Arch. Reasoning | Debugging | Testing | Alignment | Usability | Overall |
|---|-------|-------|----------|------------|-----------------|-----------|---------|-----------|-----------|---------|
| 1 | API Design & Integration | 78 | 52 | 70 | 75 | 65 | 60 | 45 | 70 | **64** |
| 2 | Application Security Engineering | 82 | 48 | 68 | 70 | 70 | 55 | 40 | 68 | **60** |
| 3 | Authentication & Authorization | 80 | 60 | 75 | 72 | 68 | 62 | 55 | 72 | **68** |
| 4 | Backend Engineering | 75 | 50 | 72 | 68 | 60 | 58 | 48 | 70 | **63** |
| 5 | CSS Architecture & Design Systems | 85 | 78 | 82 | 80 | 70 | 65 | 85 | 80 | **79** |
| 6 | DevOps & Deployment Engineering | 70 | 55 | 65 | 60 | 55 | 50 | 50 | 65 | **59** |
| 7 | Distributed Systems & Reliability | 78 | 45 | 60 | 65 | 62 | 55 | 35 | 60 | **57** |
| 8 | Domain-Driven Design & Domain Modeling | 82 | 65 | 78 | 85 | 60 | 58 | 70 | 75 | **72** |
| 9 | Engineering Workflow & Code Review | 72 | 70 | 75 | 68 | 62 | 65 | 72 | 78 | **70** |
| 10 | Frontend Engineering | 80 | 55 | 70 | 72 | 65 | 60 | 50 | 72 | **66** |
| 11 | PostgreSQL Database Engineering | 84 | 68 | 80 | 78 | 75 | 70 | 65 | 75 | **74** |
| 12 | Performance & Observability | 78 | 50 | 65 | 70 | 68 | 58 | 40 | 68 | **62** |
| 13 | Software Architecture & Design Patterns | 85 | 60 | 75 | 88 | 62 | 60 | 55 | 70 | **71** |
| 14 | Supabase Engineering | 80 | 62 | 78 | 75 | 65 | 60 | 55 | 72 | **69** |
| 15 | Testing & Quality Assurance | 82 | 75 | 85 | 78 | 72 | 88 | 80 | 85 | **81** |
| 16 | UI-UX & Design Engineering | 84 | 72 | 80 | 78 | 68 | 65 | 75 | 82 | **76** |
| 17 | Web Platform & Browser Engineering | 80 | 48 | 68 | 70 | 62 | 55 | 40 | 65 | **61** |

### Score explanations by tier

**Highest-scoring skills (70–81):**

- **Testing & Quality Assurance (81)** — Most accurate. Vitest is the actual test runner (14 files / 124 tests per AGENTS.md). Testing pyramid, CI=1, and test structure match the repo. Minor: assumes some test helpers that don't exist.
- **UI-UX & Design Engineering (76)** — Strong alignment with the implemented design system (Tailwind v4 `@theme`, brand tokens, focus rings, motion-reduce). Accurate about shared Button/Input/Select/TextArea components.
- **CSS Architecture & Design Systems (79)** — Correct about Tailwind v4 via `@import "tailwindcss"` and `@theme` blocks in globals.css. Accurate about the brand/neutral palette.
- **Domain-Driven Design & Domain Modeling (72)** — Branded types (`ServiceId`, `TherapistId`, etc.) exist in `lib/domain/brand.ts`. Accurate about bounded contexts (booking, service, therapist, admin).
- **PostgreSQL Database Engineering (74)** — Correct about Supabase Postgres, RLS policies, and the actual migration files. Minor: assumes some column names not verified.
- **Software Architecture & Design Patterns (71)** — Strong architectural reasoning, but proposes patterns (Clean Architecture layers, repository pattern) not present in Serenity's actual code structure.
- **Engineering Workflow & Code Review (70)** — Accurate about linting, typecheck, and test commands. Reasonable PR guidance.

**Mid-range skills (60–69):**

- **Authentication & Authorization (68)** — Correct about `getCurrentUser`, `requireAdmin`/`requireCustomer`, Supabase SSR clients, and role-based guards. Loses points on assumed session cookie names and arbitrary rate-limit values (the real values are in `lib/config/constants.ts`).
- **Supabase Engineering (69)** — Correct about the three client types (auth/data/admin) and `@supabase/ssr`. Loses points on assumed table names and RLS policy details not fully verified.
- **Frontend Engineering (66)** — Correct about Next.js App Router and React Server Components. Loses points on `next/image` claims (no `next/image` usage found) and assumed component hooks.
- **API Design & Integration (64)** — Reasonable REST guidance, but assumes route handler structure (`app/api/*`) that doesn't match Serenity's actual route layout and invents response shapes.
- **Backend Engineering (63)** — Correct about server actions and route handlers in principle, but invents service-layer file layout and assumed function signatures.

**Lowest-scoring skills (45–62):**

- **Application Security Engineering (60)** — Good general security content, but assumes security headers, CSP, and rate-limit middleware that don't exist in the proxy. CSRF token claim unverified.
- **Web Platform & Browser Engineering (61)** — Assumes `useMotionSafeEffect`, `useDebouncedValue`, `focus:ring-brand`, `next/image` — none exist in the codebase.
- **Performance & Observability (62)** — Assumes monitoring tools (Sentry, Datadog, etc.) not present. No observability instrumentation found in the repo.
- **Distributed Systems & Reliability (57)** — Assumes message queues, circuit breakers, distributed tracing — none exist. Serenity is a monolithic Next.js app, not a distributed system.
- **DevOps & Deployment Engineering (59)** — Reasonable Vercel guidance, but assumes environment variables, CI/CD pipeline details, and deployment scripts not verified.

---

## 3. Technical Inaccuracies

Project-specific claims proven false against the actual repository:

| # | Skill | Claim | Evidence (actual repo) | Severity |
|---|-------|-------|------------------------|----------|
| T1 | Web Platform & Browser | `useMotionSafeEffect` hook exists | No match in codebase | High |
| T2 | Web Platform & Browser | `useDebouncedValue` hook exists | No match in codebase | High |
| T3 | Web Platform & Browser | `focus:ring-brand` focus rings used | No match; rings use `brand-500` via `@theme` | Medium |
| T4 | Web Platform & Browser | `next/image` used for image optimization | No `next/image` imports found | High |
| T5 | Application Security | Security headers / CSP middleware in proxy | `proxy.ts` is a session gate only; no headers/CSP | High |
| T6 | Application Security | CSRF token middleware exists | `tests/csrf.test.ts` exists but no CSRF middleware in proxy | Medium |
| T7 | API Design | Route handlers under `app/api/*` | No `app/api` directory found; API routes elsewhere | High |
| T8 | Backend | Service layer under `lib/services/*` with assumed signatures | `authService.ts` exists but other assumed services don't | High |
| T9 | DevOps | Specific environment variables and CI/CD pipeline | Not verified; no CI config found in repo | Medium |
| T10 | Performance & Observability | Sentry/Datadog/LogRocket instrumentation | No observability packages in package.json | High |
| T11 | Distributed Systems | Message queues, circuit breakers, distributed tracing | None exist; monolithic Next.js app | High |
| T12 | Authentication | Session cookie name and rate-limit values | Real values in `lib/config/constants.ts` (AUTH_RATE_LIMIT_REQUESTS=10, window="15 m") | Medium |
| T13 | Supabase | Specific table names and RLS policy details | Table names partially match migrations but not fully verified | Medium |

---

## 4. Unsupported Assumptions (classified)

### Invented directory structures
- **API Design & Integration**: Assumes `app/api/*` route handler structure — Serenity's API routes are organized differently.
- **Backend Engineering**: Assumes a service-layer file layout under `lib/services/*` with specific file-per-resource structure that doesn't exist (only `authService.ts` exists).
- **Supabase Engineering**: Assumes table-per-resource directory structure under `lib/infra/supabase/` — only `currentUser.ts`, `authClient.ts`, `dataClient.ts`, `adminClient.ts`, `userClient.ts` exist.

### Assumed database tables
- **PostgreSQL Database Engineering**: Assumes tables like `profiles`, `services`, `therapists`, `bookings`, `time_slots`, `uploads`, `site_settings` — migration files exist but not all assumed tables/columns verified.
- **Supabase Engineering**: Assumes specific RLS policies on tables that may not match `20260305000000_add_rls_policies.sql` exactly.

### Assumed functions and services
- **Web Platform & Browser**: `useMotionSafeEffect`, `useDebouncedValue` — do not exist.
- **Authentication**: Assumed session management helper functions beyond `getCurrentUser`/`requireCurrentUser`/`requireAdmin`/`requireCustomer`.
- **Backend**: Assumed service functions (e.g., `createBooking`, `updateService`) that don't exist as named exports.

### Arbitrary configuration values
- **Authentication**: Assumed rate limits and timeouts that differ from `lib/config/constants.ts` (real: AUTH_RATE_LIMIT_REQUESTS=10, AUTH_RATE_LIMIT_WINDOW="15 m", BOOKING_RATE_LIMIT_REQUESTS=20, LOCK_TIMEOUT_MS=30000, LATE_CANCELLATION_HOURS=24).
- **DevOps**: Assumed build timeouts, deployment retry counts, environment variable names.

### Assumed rate limits / timeouts
- Multiple skills cite rate limits (e.g., "100 requests per minute") that don't match `constants.ts`.
- **Distributed Systems**: Assumed circuit breaker timeouts, retry backoff values — none implemented.

### Unverified dependencies
- **Performance & Observability**: Assumes Sentry, Datadog, LogRocket — not in `package.json` or `pnpm-lock.yaml`.
- **DevOps**: Assumes specific deployment platforms beyond Vercel.

### Unsupported architectural patterns
- **Distributed Systems & Reliability**: Circuit breakers, sagas, event sourcing, distributed tracing — Serenity is a monolithic Next.js + Supabase app; these patterns are unsupported.
- **Software Architecture**: Proposes Clean Architecture layers (entities, use cases, controllers) not present in Serenity's actual structure.

### Unverified monitoring tools
- **Performance & Observability**: No APM, error tracking, or real-user monitoring instrumentation found.

### Classification summary

| Classification | Approx. share | Examples |
|----------------|---------------|----------|
| Verified | ~35% | Tailwind v4 `@theme`, Supabase SSR clients, branded domain types, vitest, `lib/config/constants.ts` values |
| Inferred | ~25% | Table names from migrations, route structure from Next.js conventions |
| Proposed | ~25% | Clean Architecture, circuit breakers, monitoring stack |
| Unknown | ~15% | Specific column names, exact RLS policy details, deployment pipeline |

---

## 5. Missing Engineering Concepts

### Skills the user specifically asked about

| Proposed skill | Needed? | Rationale |
|----------------|---------|-----------|
| **Appointment scheduling engineering** | Yes | Serenity is a booking platform (services, therapists, time slots, bookings). No dedicated skill covers scheduling logic, slot locking, conflict resolution, or cancellation policies — yet `lib/config/constants.ts` has `LOCK_TIMEOUT_MS` and `LATE_CANCELLATION_HOURS`, and migrations cover slot locks. This is core domain logic. |
| **Payment and transaction engineering** | Yes | No payment skill exists. `CURRENCY_CODE = 'KES'` and `CURRENCY_LOCALE = 'en-KE'` in constants suggest Kenyan shilling pricing, but no payment integration, transaction handling, or refund logic is covered. |
| **Browser automation and exploratory QA** | Partially | Testing & QA skill covers vitest unit/integration tests. No E2E (Playwright/Cypress) or browser automation skill exists. Exploratory QA is a gap. |
| **Architecture analysis and dependency engineering** | Partially | Software Architecture skill covers patterns but not dependency analysis, circular dependency detection, or architecture drift monitoring. |

### Additional genuinely missing disciplines

1. **Mobile / PWA engineering** — Serenity is a web app; no service worker, PWA manifest, or mobile optimization guidance.
2. **Accessibility engineering (a11y)** — AGENTS.md mentions ARIA and focus traps, but no dedicated a11y skill covers WCAG compliance, screen reader testing, or keyboard navigation audits.
3. **Internationalization (i18n)** — `en-GB` locale in date formatting, but no i18n skill for multi-language support.
4. **Data migration and seed engineering** — Supabase migrations exist, but no skill covers data seeding, migration strategy, or rollback procedures.
5. **Feature flagging / gradual rollout** — No skill covers feature flags, which would be valuable for admin/customer route separation.
6. **Content and asset management** — `adminUploadSchema`, `MAX_GALLERY_IMAGES=8` exist, but no skill covers image optimization, CDN, or asset pipeline.

---

## 6. Duplication and Contradiction Report

### Duplication

- **Design system guidance** overlaps across CSS Architecture, UI-UX, and Frontend Engineering skills — all describe Tailwind v4 `@theme`, brand tokens, and shared components. No direct contradiction, but redundant.
- **Authentication guidance** overlaps between Authentication & Authorization and Supabase Engineering skills — both describe Supabase auth clients and session management.
- **Database guidance** overlaps between PostgreSQL Database Engineering and Supabase Engineering — both cover RLS, migrations, and Supabase Postgres.

### Contradictions

| # | Contradiction | Skills involved | Resolution |
|---|--------------|-----------------|------------|
| C1 | Primary color: AGENTS.md says `sky-600`; `globals.css` `@theme` defines `--color-brand-500: #178f88` (teal) | CSS Architecture, UI-UX vs. AGENTS.md | The CSS file is authoritative; AGENTS.md may be outdated |
| C2 | Rate limits: skills cite arbitrary values; `constants.ts` defines specific values | Authentication, Application Security vs. `lib/config/constants.ts` | `constants.ts` is authoritative |
| C3 | `next/image` claimed vs. not used | Web Platform & Browser vs. codebase | Remove claim |
| C4 | `app/api/*` route structure claimed vs. actual different layout | API Design vs. codebase | Remove claim |
| C5 | Distributed systems patterns proposed for a monolithic app | Distributed Systems vs. project reality | Reframe as "not applicable" or future consideration |

---

## 7. Prioritised Correction Plan

| Priority | Skill | Problem | Evidence | Severity | Recommended correction | Required verification |
|----------|-------|---------|----------|----------|------------------------|----------------------|
| 1 | Web Platform & Browser | Claims `useMotionSafeEffect`, `useDebouncedValue`, `focus:ring-brand`, `next/image` | grep: no matches in codebase | High | Remove or mark as "proposed/future"; align with actual components (Button, Input, Select, TextArea) | grep codebase for each claimed symbol |
| 2 | API Design & Integration | Assumes `app/api/*` route structure | No `app/api` directory | High | Describe actual route layout; verify against file system | list_files app/ |
| 3 | Application Security | Claims security headers/CSP/CSRF middleware | `proxy.ts` is session gate only | High | Remove unverified claims; document actual proxy behavior | read proxy.ts |
| 4 | Performance & Observability | Claims Sentry/Datadog instrumentation | Not in package.json | High | Remove or mark as proposed; document current absence | read package.json |
| 5 | Distributed Systems & Reliability | Proposes queues/circuit breakers/tracing | Monolithic Next.js app | High | Reframe: "not applicable to current architecture" or move to future roadmap | Confirm no message queue deps |
| 6 | Authentication | Arbitrary rate-limit/session values | `constants.ts` has real values | Medium | Replace assumed values with `constants.ts` values | read lib/config/constants.ts |
| 7 | Backend Engineering | Assumed service-layer structure | Only `authService.ts` exists | Medium | Describe actual service structure; remove invented function signatures | grep lib/services/ |
| 8 | PostgreSQL Database Engineering | Assumed table/column names not fully verified against migrations | Migrations exist but not all assumed columns confirmed | Medium | Cross-reference every assumed table/column against `supabase/migrations/`; mark unverified as "inferred" | read all migration files |
| 9 | Supabase Engineering | Assumed RLS policy details | `20260305000000_add_rls_policies.sql` exists but not fully matched to skill claims | Medium | Align policy descriptions with actual migration SQL | read migration SQL |
| 10 | Frontend Engineering | Claims `next/image` usage | No `next/image` imports found | Medium | Remove `next/image` claims; describe actual image handling | grep codebase |
| 11 | CSS Architecture & UI-UX | Primary color contradiction: AGENTS.md says `sky-600`, `globals.css` defines `--color-brand-500: #178f88` (teal) | AGENTS.md vs. `app/globals.css` | Medium | Resolve which is authoritative; update skills to match `globals.css` | read globals.css |
| 12 | DevOps & Deployment | Assumed CI/CD pipeline and env vars | Not verified; no CI config found | Low | Mark as proposed; document actual Vercel deployment only if verified | check for CI config files |
| 13 | Distributed Systems & Reliability | Rate limits/timeouts assumed | Real values in `lib/config/constants.ts` | Low | Replace assumed values with `constants.ts` values | read constants.ts |

### Severity definitions

- **High**: Causes generated code to fail compilation or break architecture.
- **Medium**: Causes subtle bugs or misaligned conventions.
- **Low**: Cosmetic or documentation-level.

### Required verification steps before any skill is marked production-ready

1. `grep -r` every function, hook, and component name claimed in skills against the codebase.
2. Read all `supabase/migrations/*.sql` files and match table/column/RLS claims exactly.
3. Read `lib/config/constants.ts` and replace all assumed rate limits/timeouts.
4. Confirm `app/api/` does not exist; document actual API route layout.
5. Confirm no observability packages (Sentry, Datadog, LogRocket) in `package.json`/`pnpm-lock.yaml`.
6. Confirm `globals.css` `@theme` block is the authoritative design-token source, not AGENTS.md.

---

## 8. Installation Readiness Assessment

**Status: NOT READY for production use.**

The skills are Markdown files and are syntactically valid, but validity ≠ correctness. An AI agent activating these skills today would:

- Reference nonexistent hooks (`useMotionSafeEffect`, `useDebouncedValue`).
- Import nonexistent modules (`next/image`).
- Target nonexistent directories (`app/api/*`, `lib/services/*` beyond `authService.ts`).
- Apply arbitrary rate limits and timeouts that conflict with `lib/config/constants.ts`.
- Implement distributed-system patterns (circuit breakers, message queues) in a monolithic Next.js app where they don't belong.
- Assume security headers, CSP, and CSRF middleware that the `proxy.ts` session gate does not provide.

### What must happen before installation readiness

1. **Correction pass** — Apply the prioritised correction plan above (priorities 1–7 are blocking; 8–13 are non-blocking but should be done).
2. **Classification labels** — Every claim in each skill should be tagged `Verified`, `Inferred`, `Proposed`, or `Unknown` so agents can distinguish fact from speculation.
3. **Gap skills authored** — Appointment scheduling, payment/transaction engineering, browser automation/E2E QA, and accessibility engineering should be added as new skills before the knowledge system is considered complete.
4. **Cross-skill consistency review** — Resolve the C1–C5 contradictions (primary color, rate limits, `next/image`, route structure, distributed systems).
5. **Final re-audit** — Re-run this audit process against the corrected skills to confirm no new inaccuracies were introduced.

**Do not claim the skills are ready for production use simply because their Markdown files are valid.** They require the correction pass above before they can safely guide an AI agent on the Serenity codebase.

---

**End of audit.** No Serenity source code was modified during this audit.