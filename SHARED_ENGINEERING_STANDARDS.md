# SHARED ENGINEERING STANDARDS

> **Purpose:** Cross-cutting engineering standards referenced by all Serenity skills.
> **Scope:** Evidence-based investigation, architectural decision-making, error handling, type safety, security, testing, code review, documentation, dependency management, change control.
> **Classification:** General engineering principles (not Serenity-specific unless noted).

---

## 1. Evidence-Based Investigation Protocol

Every project-specific claim in any skill or agent output MUST be classified as one of:

| Classification | Definition | Requirement |
|---------------|------------|-------------|
| **VERIFIED** | Directly confirmed in repository source code, config, or migration files. | Must include source file reference. |
| **INFERRED** | Supported by evidence (test files, type definitions, imports) but not conclusively established. | Must state evidence basis. |
| **PROPOSED** | Recommended future architecture — not currently implemented. | Must be clearly labeled as proposed. |
| **UNKNOWN** | Insufficient evidence to determine. | Must not be presented as fact. |

**Rule:** Never present PROPOSED or UNKNOWN information as VERIFIED.

**Verification checklist before making a project-specific claim:**
1. Search codebase with `search_grep` for the symbol/function/file.
2. Read the actual file with `read_file`.
3. Check `SERENITY_ENGINEERING_BASELINE.md` for prior verification.
4. If not found, classify as UNKNOWN — do not invent.

---

## 2. Architectural Decision-Making

### ADR (Architecture Decision Record) Format

When proposing or documenting an architectural decision, use:

```
## ADR-NNN: Title

**Status:** Proposed | Accepted | Deprecated | Superseded
**Date:** YYYY-MM-DD
**Context:** What is the issue we're seeing that is motivating this decision?
**Decision:** What is the change that we're proposing and/or doing?
**Consequences:** What becomes easier or more difficult to do because of this change?
**Alternatives considered:** What other options were evaluated?
```

### Decision Principles for Serenity

1. **Monolithic first:** Serenity is a Next.js + Supabase monolith. Do not introduce distributed systems patterns (message queues, circuit breakers, sagas) without a justified architectural requirement documented as an ADR.
2. **Server-side enforcement:** Role checks (`requireAdmin`, `requireCustomer`) are server-side only. The proxy (`proxy.ts`) is a session gate only. Never move role checks to the proxy.
3. **Repository pattern:** Data access via factory functions with interfaces. Maintain this pattern for new repositories.
4. **Service layer:** Business logic via dependency injection (`createDefaultDeps()`). Maintain for new services.
5. **Domain errors:** Use typed error classes from `lib/domain/errors.ts`. Do not throw generic `Error`.
6. **Branded types:** Use branded IDs (`ServiceId`, `BookingId`, etc.) for domain identifiers.
7. **Constants centralization:** All configuration values go in `lib/config/constants.ts`. Do not hardcode magic numbers.

---

## 3. Error Handling Standards

### Domain Error Hierarchy

```
DomainError (base)
├── ValidationError    — invalid input
├── NotFoundError      — entity not found
├── ConflictError      — state conflict (e.g., slot already locked)
├── UnauthorizedError  — not authenticated
├── ForbiddenError     — authenticated but not authorized
└── InternalError      — unexpected server error
```

**Rule:** Always throw domain errors, never generic `Error`. Map domain errors to HTTP status codes in route handlers.

### Error Handling Checklist

- [ ] All service functions throw domain errors on failure.
- [ ] Route handlers catch domain errors and return appropriate HTTP status codes.
- [ ] Client-side error boundaries exist (`app/error.tsx`, `app/global-error.tsx`).
- [ ] Errors are logged via `logger` from `lib/utils/logger.ts`.
- [ ] No sensitive data (passwords, tokens) in error messages or logs.

---

## 4. Type Safety Standards

- **TypeScript strict mode** enabled (`tsconfig.json`).
- **Branded types** for domain identifiers (`lib/domain/brand.ts`).
- **Zod schemas** for all user input validation (`lib/utils/validation.ts`).
- **No `any`** — use `unknown` and narrow with type guards.
- **Shared types** in `lib/domain/*.types.ts`, exported via `lib/domain/index.ts`.
- **API input types** inferred from Zod schemas (`z.infer<typeof schema>`).
- **Repository interfaces** defined alongside implementations (`lib/infra/supabase/*.repo.ts`).

---

## 5. Security Standards

### Authentication & Authorization
- Session management via Supabase SSR (`@supabase/ssr`).
- Role enforcement server-side only (`requireAdmin`, `requireCustomer`).
- Proxy (`proxy.ts`) is a session gate — redirects unauthenticated users. Does NOT enforce roles.

### Rate Limiting
- Auth endpoints: 10 requests / 15 minutes (`AUTH_RATE_LIMIT_REQUESTS`, `AUTH_RATE_LIMIT_WINDOW`).
- Booking endpoints: 20 requests / 15 minutes (`BOOKING_RATE_LIMIT_REQUESTS`, `BOOKING_RATE_LIMIT_WINDOW`).
- Implementation: Upstash Redis + `@upstash/ratelimit` (`lib/infra/upstash/ratelimit.ts`).

### Input Validation
- All user input validated with Zod schemas (`lib/utils/validation.ts`).
- Password policy: minimum 8 characters (`MIN_PASSWORD_LENGTH`).

### Data Access
- RLS policies on Supabase tables (`supabase/migrations/20260305000000_add_rls_policies.sql`).
- Admin client uses service role (bypasses RLS) — use only for admin operations.
- User client uses RLS-enforced access.

### Security Headers
- **NOT currently implemented.** No CSP, HSTS, or security headers in `proxy.ts` or `next.config.ts`.
- **PROPOSED:** Add security headers via `next.config.ts` headers configuration or middleware.

### CSRF
- `tests/csrf.test.ts` exists but no CSRF middleware in `proxy.ts`.
- **STATUS:** UNKNOWN whether CSRF protection is implemented.

---

## 6. Testing Standards

### Test Pyramid

```
         /\
        /  \  E2E (none currently)
       /----\
      /      \  Integration (API route tests)
     /--------\
    /          \  Unit (domain, services, repos)
   /------------\
```

### Test Conventions

- **Runner:** Vitest (`vitest.config.ts`).
- **CI Mode:** `CI=1 npm test` (non-watch).
- **File naming:** `*.test.ts` in `tests/` directory.
- **Mocking:** Mock repositories and Supabase clients. Do not hit real database in unit tests.
- **Coverage:** Not currently measured. **PROPOSED:** Add coverage reporting.
- **Test helpers:** Factory functions in test files (`createDeps()`, `mockUser()`, etc.).

### Testing Checklist

- [ ] Unit tests for all domain logic and service functions.
- [ ] API route tests for all endpoints (auth + happy path + error cases).
- [ ] Repository tests with mocked Supabase clients.
- [ ] No tests hit real database or external services.
- [ ] Tests run in CI mode (`CI=1`) without hanging.

---

## 7. Code Review Standards

### Pre-Review Checklist (Author)
- [ ] `npm run typecheck` passes (no TypeScript errors).
- [ ] `CI=1 npm test` passes (all tests green).
- [ ] `npm run lint` passes (no ESLint errors).
- [ ] No `console.log` in production code (use `logger`).
- [ ] No hardcoded secrets or API keys.
- [ ] All new functions have JSDoc or are self-documenting.
- [ ] New domain types added to `lib/domain/index.ts` exports.

### Review Focus Areas
1. **Correctness:** Does the code do what it claims?
2. **Security:** No injection, no auth bypass, no data leakage.
3. **Performance:** No N+1 queries, no unnecessary re-renders.
4. **Maintainability:** Clear naming, reasonable function size, single responsibility.
5. **Test coverage:** New code has corresponding tests.

---

## 8. Documentation Standards

- **AGENTS.md:** Project-specific notes (how to run, design system decisions, conventions). Keep short and current.
- **SERENITY_ENGINEERING_BASELINE.md:** Authoritative reference for all engineering facts.
- **Skill files:** Each skill in `.polydev/skills/<name>/skill.md` with clear scope, activation conditions, and cross-references.
- **Code comments:** JSDoc for public APIs. Inline comments for non-obvious logic only.
- **README.md:** Project overview and setup instructions.

---

## 9. Dependency Management

- **Package Manager:** pnpm (`pnpm-lock.yaml`).
- **Install:** `pnpm install` (or `npm install` as fallback).
- **Adding dependencies:** Justify in PR. Prefer existing packages. Check `package.json` before adding.
- **No unnecessary dependencies:** Plain HTML/CSS/JS where possible (per project rules).
- **Lock file:** Always commit `pnpm-lock.yaml` changes.

---

## 10. Change Control

### Rules (from project context)
- Do not modify Serenity source code during skill remediation.
- Do not install dependencies during skill remediation.
- Do not change application configuration during skill remediation.
- Do not perform database migrations during skill remediation.
- Do not deploy anything during skill remediation.
- Preserve original skill files until replacements are validated.

### Skill Modification Process
1. Read existing skill completely.
2. Verify all project-specific claims against repository.
3. Classify claims (VERIFIED/INFERRED/PROPOSED/UNKNOWN).
4. Correct inaccuracies while preserving technical depth.
5. Add cross-references to baseline and shared standards.
6. Validate with independent audit.

---

*This document is referenced by all Serenity skills. Skills should cross-reference specific sections rather than duplicating content.*
