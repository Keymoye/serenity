# Serenity Spa — Product Requirements & Analysis Pack

> **Status:** Draft for review · **Version:** 1.0 · **Owner:** Product (spa owner + engineering lead)
> **Scope:** Requirements and product analysis **only**. This pack contains **no application code** and does not change the codebase. It is the input to the PRD, system architecture, database design, API design, UI/UX design and implementation roadmap.

---

## 1. Why this pack exists

Serenity is a working Next.js + Supabase spa booking application. It already does one thing well: a customer can browse services, pick a therapist, lock a slot for 30 seconds and confirm a booking, while an admin manages services, therapists, schedules and bookings.

This pack answers the questions that come **next**:

- What *else* does a real spa need, and what is genuinely required for a first usable release?
- Which features are cheap and high value, and which are expensive and only matter at scale?
- What business rules must be enforced, and where (database, service layer, UI)?
- What must be true before payments, rooms, staff logins or multi-branch can be added safely?

It is deliberately **opinionated about sequencing** and deliberately **silent about business policy** where the spa owner has not decided yet — those gaps are recorded as open decisions (§11) instead of being invented.

---

## 2. How to read this pack

| If you want to… | Read |
|---|---|
| Understand the whole product in one pass | `01` → `07` → `09` |
| Write the PRD | `01`, `02`, `07` |
| Design the database / API | `02`, `05`, `10` |
| Design UI/UX | `04`, `06`, `12` |
| Plan engineering work | `08`, `09`, `10` |
| Brief stakeholders on risk | `11`, `03` |
| Test or QA the release | `05`, `12` |

**Document map**

| # | Document | Purpose |
|---|----------|---------|
| 00 | `README.md` | This index, conventions, open-decision summary |
| 01 | `01-feature-catalogue.md` | Every feature (A–K), with value, user, dependencies, priority, complexity, rules, AC |
| 02 | `02-functional-requirements.md` | Detailed FR specification: actors, flows, validation, postconditions |
| 03 | `03-non-functional-requirements.md` | Measurable NFRs: performance, a11y, security, privacy, reliability, SEO |
| 04 | `04-roles-permissions-matrix.md` | Six roles × actions, data visibility, small-spa role combining |
| 05 | `05-business-rules-catalogue.md` | BR-### rules, enforcement point, test obligation |
| 06 | `06-user-journeys.md` | Eleven end-to-end journeys with alternate and failure flows |
| 07 | `07-mvp-scope.md` | The first release, and what is explicitly postponed |
| 08 | `08-prioritization-matrix.md` | Value vs. cost scoring for every feature |
| 09 | `09-roadmap.md` | Five phases with entry/exit criteria |
| 10 | `10-dependency-map.md` | Dependency graph, critical path, enablers |
| 11 | `11-risks-assumptions.md` | Risk register, assumptions, open decisions |
| 12 | `12-acceptance-criteria.md` | Given/When/Then criteria, definition of done, release gates |

---

## 3. ID conventions (stable — do not renumber)

| Prefix | Meaning | Example |
|--------|---------|---------|
| `FR-###` | Functional requirement / feature (1:1 with catalogue) | `FR-035` slot hold |
| `NFR-###` | Non-functional requirement | `NFR-012` p95 API latency |
| `BR-###` | Business rule | `BR-007` therapist overlap |
| `JR-#` | User journey | `JR-3` customer books |
| `AC-###` | Acceptance criteria (same number as its FR) | `AC-035` |
| `RSK-###` | Risk | `RSK-004` M-PESA sandbox limits |
| `ASM-###` | Assumption | `ASM-002` single branch |
| `OD-##` | Open decision (business policy not yet set) | `OD-03` cancellation window |
| `ROLE-#` | Role | `ROLE-4` receptionist |

**Priority scale**

| Priority | Meaning |
|----------|---------|
| **P0** | Essential MVP — the release is not usable without it |
| **P1** | Important — first post-MVP increment, high value/cost ratio |
| **P2** | Advanced — needed when the business grows or volume increases |
| **P3** | Optional — specialised, low frequency, or high cost for low value |

**Complexity:** `S` ≤ ~1 day · `M` ~2–5 days · `L` > ~1 week or cross-cutting.

**Current state marker** used in `01`:
`[BUILT]` implemented today · `[PARTIAL]` some of it exists · `[GAP]` not implemented.

---

## 4. Baseline: what Serenity already does

Verified against the repository (not assumed):

- **Stack:** Next.js 16 App Router, React 19, Tailwind v4, TypeScript, Supabase (Postgres + Auth + Storage + RLS), Zod, Resend, Upstash Redis, Vitest (12 files / 114 tests).
- **Architecture:** 4 layers — UI → API routes → application services → repositories → external. No Supabase imports outside `lib/infra/`; no HTTP concerns outside `app/api/`.
- **Booking:** 4-step wizard (service → therapist → date/time → confirm), `POST /api/booking/availability`, `POST /api/booking/lock`, `POST /api/booking/confirm`, `DELETE /api/booking/[id]`.
- **Concurrency:** `try_lock_slot` Postgres RPC (atomic `UPDATE`), 30-second `LOCK_TIMEOUT_MS`, lock ownership via `time_slots.locked_by`, unique index on `bookings.time_slot_id`, three-layer double-booking defence.
- **Auth:** email + password, Google OAuth (PKCE), magic link, password reset, middleware route guards, `requireAdmin()` / `requireCustomer()`, Upstash rate limiting on auth endpoints.
- **Admin:** dashboard with 3 counters, bookings list, therapists CRUD + activate/deactivate, services CRUD + image gallery, weekly schedule (time slots) CRUD, messages inbox, site settings.
- **Customer:** dashboard with upcoming bookings, booking history, profile edit, avatar upload, change password, cancel booking.
- **Notifications:** transactional email only (booking confirmation, admin new-booking alert, cancellation, late-cancellation alert).
- **Domain model:** `profiles`, `services`, `service_images`, `therapists`, `therapist_service`, `time_slots`, `bookings`, `messages`, `site_settings`.
- **Roles:** exactly two — `admin`, `customer`.

**What is absent today:** payments (M-PESA or otherwise), rooms/resources, reviews, favourites, packages, gift cards, promo codes, CRM/segmentation/loyalty, reporting beyond 3 counters, staff logins, audit log, SMS/WhatsApp, waitlist, recurring bookings, multi-service appointments, multi-branch, tax engine, refunds, invoices.

---

## 5. Open decisions the business must make (summary)

These are **not** engineering choices. Each is recorded with a recommended default in `11-risks-assumptions.md`; until decided, the recommendation is provisional and must not be hard-coded as policy.

| ID | Decision | Recommended default | Blocks |
|----|----------|--------------------|--------|
| OD-01 | Cancellation deadline | 24 h before start (constant already exists) | BR-017, FR-018 |
| OD-02 | Late-cancellation / no-show consequence | Flag + record, no fee in MVP | FR-045, BR-018 |
| OD-03 | Deposit requirement | None in MVP; 50 % deposit in Phase 3 | FR-078 |
| OD-04 | Booking horizon | 60 days ahead | FR-033 |
| OD-05 | Minimum notice for online booking | 2 hours | FR-033, BR-003 |
| OD-06 | Opening hours & weekly pattern | Mon–Fri 09:00–19:00, Sat–Sun 10:00–18:00 | FR-040 |
| OD-07 | Buffers (prep/cleanup) | 0 min in MVP, configurable per service in P1 | FR-039, BR-006 |
| OD-08 | Tax / VAT treatment | Prices are tax-inclusive, no tax engine in MVP | FR-064, FR-082 |
| OD-09 | Currency & rounding | KES, whole shillings | FR-064 |
| OD-10 | Therapist self-service | Not in MVP; reception/admin manage schedules | FR-051 |
| OD-11 | Room/resource modelling | Not in MVP; single implicit room | FR-071 |
| OD-12 | Refund policy | Manual, case-by-case, recorded | FR-080 |

---

## 6. Document conventions

- **Tables are normative.** Where a table and prose disagree, the table wins.
- **"Current state"** notes describe the repository at the time of writing and will drift; re-verify before relying on them for estimates.
- **Business rules are referenced, not repeated.** Features cite `BR-###`; rules live in `05`.
- **Acceptance criteria are 1:1 with features** (`AC-###` ↔ `FR-###`) and are written Given/When/Then in `12`.
- **No feature is prioritised because a competitor has it.** Every priority in `08` is justified by business value and implementation cost for a single-branch Kenyan spa.