# 12 — Feature Acceptance Criteria

> **Format:** Given / When / Then. Each `AC-###` matches its `FR-###` in `01`/`02`.
> **Scope:** full Given/When/Then for all **P0** features, plus the P1 features that change booking semantics. Remaining features inherit the pattern.
> **Test mapping** references the existing Vitest suites so nothing is aspirational.

---

## 1. Definition of Done (applies to every feature)

1. `npm run typecheck` clean.
2. `npm run lint` clean (no new warnings).
3. `CI=1 npm test` green, with new tests for each cited `BR-###`.
4. `npm run build` succeeds.
5. No `lib/infra` import in UI; no HTTP object in a service.
6. Every input Zod-validated; every error mapped to `{ error, code }`.
7. Keyboard reachable, labelled, focus-visible.
8. No P0 rule enforced only in the UI.
9. Feature flag present if the feature is risky (payments, rooms, multi-branch).

---

## 2. Discovery & identity

### AC-001 · Service catalogue
- **Given** at least one active service, **When** a guest opens `/`, **Then** each active service renders with image, name, category, duration and formatted KES price.
- **Given** an inactive service, **When** the catalogue loads, **Then** it is absent.
- **Given** a service with no image, **When** it renders, **Then** a neutral placeholder appears (no broken image).

### AC-003 · Service detail
- **Given** an active service, **When** a guest opens `/services/[id]`, **Then** description, gallery, duration, price, assigned active therapists and a "Book now" CTA render.
- **Given** an unknown id, **When** opened, **Then** a 404 page renders (no stack trace).
- **Given** a service with no therapists, **When** opened, **Then** the page still renders and booking shows an empty state at step 2.

### AC-007 · Registration
- **Given** a valid payload, **When** posted to `/api/auth/register`, **Then** 201 with user + session and a profile row exists.
- **Given** a weak password, **When** submitted, **Then** 400 and no account is created.
- **Given** an existing email, **When** submitted, **Then** a generic error (no enumeration).
- **Given** 11 requests in 15 min, **When** the 11th is sent, **Then** 429.

### AC-008 · Login / logout
- **Given** valid credentials, **When** posted, **Then** 200 with session and redirect to a safe `next` or `/dashboard`.
- **Given** `next = //evil.com`, **When** login succeeds, **Then** redirect goes to `/dashboard`.
- **Given** a session, **When** logout is posted, **Then** 200 and protected routes redirect to login.

### AC-009 · Password reset
- **Given** any email, **When** requested, **Then** 200 with an identical generic message.
- **Given** a valid token, **When** a compliant password is set, **Then** 200 and the user can log in.
- **Given** an expired token, **When** used, **Then** 400 with a "request a new link" message.

### AC-012 · Profile
- **Given** an authenticated customer, **When** `PATCH /api/profile` with a valid name/phone, **Then** 200 and the navbar reflects the change.
- **Given** a 3 MB file, **When** uploaded, **Then** 400 `FILE_TOO_LARGE`.
- **Given** a `.exe`, **When** uploaded, **Then** 400 `INVALID_TYPE`.

---

## 3. Booking lifecycle (the core)

### AC-027 · Service step
- **Given** a guest at `/book`, **When** step 1 loads, **Then** only active services are selectable.
- **Given** no active services, **When** step 1 loads, **Then** an empty state with guidance renders.

### AC-028 · Therapist step
- **Given** a service with 2 assigned active therapists, **When** step 2 loads, **Then** exactly those 2 render.
- **Given** a service with none, **When** step 2 loads, **Then** an empty state and a back action render.

### AC-029 · Date & time
- **Given** a future date, **When** selected, **Then** available slots render sorted by start time.
- **Given** a past date, **When** selected, **Then** it is not selectable.
- **Given** a date with no slots, **When** selected, **Then** a "no availability" message with a next-date suggestion renders.

### AC-030 · Availability
- **Given** a booked slot, **When** availability is requested, **Then** it is excluded.
- **Given** a slot locked by another user, **When** availability is requested, **Then** it is excluded.
- **Given** a slot locked by the current user, **When** availability is requested, **Then** it is included.
- **Given** a therapist not assigned to the service, **When** availability is requested, **Then** 400 `THERAPIST_NOT_ASSIGNED`.
- **Given** a missing therapistId, **When** requested, **Then** 400 `THERAPIST_REQUIRED`.

### AC-031 · Slot hold
- **Given** a free slot, **When** locked, **Then** 200 and `locked_until ≈ now + 30 s` with `locked_by = user`.
- **Given** a slot locked by another user, **When** locked, **Then** 409 `SLOT_TAKEN`.
- **Given** an expired lock, **When** re-locked, **Then** 200 (lock reclaimed).
- **Given** two parallel locks, **When** both sent, **Then** exactly one 200 and one 409.

### AC-032 · Confirmation
- **Given** a held slot owned by the caller, **When** confirmed, **Then** 201 with a booking whose `status = confirmed` and a reference code.
- **Given** a slot already booked, **When** confirmed, **Then** 409 and no booking row exists.
- **Given** a lock owned by another user, **When** confirmed, **Then** 409.
- **Given** the email provider is down, **When** confirmed, **Then** 201 (email failure is non-fatal).
- **Given** a double-click, **When** both requests arrive, **Then** one 201 and one 409.

### AC-033 · Reference code
- **Given** 1000 confirmations, **When** generated, **Then** all codes match `SS-\d{6}-[A-Z0-9]{5}` and are unique.

### AC-034 / AC-035 · Double-booking & concurrency
- **Given** one free slot, **When** 2 confirms run in parallel, **Then** exactly one 201 and one 409 (test: `tests/booking.service.test.ts`).
- **Given** a duplicate insert attempt, **When** executed, **Then** the unique index on `time_slot_id` raises (test: `tests/infra.repo.test.ts`).

### AC-042 · Status lifecycle
- **Given** `pending`, **When** confirmed, **Then** `confirmed`.
- **Given** `confirmed`, **When** cancelled, **Then** `cancelled`.
- **Given** `completed`, **When** any transition is attempted, **Then** 409 and no write.
- **Given** an unknown status string, **When** posted, **Then** 400.

### AC-018 · Cancellation
- **Given** a booking starting in 48 h, **When** cancelled, **Then** 200, status `cancelled`, slot reopened.
- **Given** a booking starting in 23 h (OD-01 = 24 h), **When** cancelled, **Then** 403 `LATE_CANCELLATION` and a manager alert exists.
- **Given** an already-cancelled booking, **When** cancelled again, **Then** 200 with no additional email.
- **Given** another customer's booking, **When** cancelled, **Then** 404.

---

## 4. Phase 2 (P1) semantics

### AC-019 · Reschedule
- **Given** a confirmed booking outside the deadline, **When** rescheduled to a free slot, **Then** 200, new slot consumed, old slot free.
- **Given** a taken slot, **When** rescheduled, **Then** 409 and the original booking is unchanged.
- **Given** a forced failure mid-transaction, **When** it occurs, **Then** rollback leaves the original slot booked.
- **Given** the current user's own slot, **When** availability is loaded, **Then** it appears free.

### AC-036 · Buffers
- **Given** a service with 15 min cleanup, **When** availability is computed, **Then** the occupied interval extends 15 min past `end_time`.
- **Given** a buffer change, **When** applied, **Then** existing bookings are unchanged.

### AC-037 · Hours / breaks / leave
- **Given** a therapist on break 13:00–14:00, **When** availability is requested, **Then** overlapping slots are excluded.
- **Given** approved leave on a date, **When** availability is requested, **Then** no slots are returned.

### AC-039 · Walk-in
- **Given** a receptionist, **When** booking 5 min from now, **Then** it succeeds (`MIN_NOTICE` waived) with `channel = walk_in`.
- **Given** a guest with only a phone number, **When** booked, **Then** a guest customer record is created.

### AC-041 · No-show
- **Given** a confirmed booking whose start has passed, **When** marked no-show, **Then** 200 and the slot stays consumed.
- **Given** a booking in the future, **When** marked no-show, **Then** 409.

### AC-051 / AC-052 · Staff logins & RBAC
- **Given** a receptionist, **When** calling an admin route, **Then** 403.
- **Given** a therapist, **When** reading another therapist's schedule, **Then** 403/empty.
- **Given** a customer, **When** setting `role = admin` in a request, **Then** it is ignored.

### AC-088 · Admin calendar
- **Given** 10 bookings today, **When** the calendar opens, **Then** all 10 render on the correct therapist row.
- **Given** a drag to an overlapping slot, **When** dropped, **Then** 409 and the card returns.

### AC-100 · Audit log
- **Given** an admin changes a service price, **When** saved, **Then** an `audit_log` row records actor, before/after and timestamp.
- **Given** any user, **When** attempting to update an audit row, **Then** it is denied.

### AC-108 · Reminders
- **Given** a booking in 24 h without `reminded_at`, **When** the job runs, **Then** one email is sent and `reminded_at` is set.
- **Given** the job runs again, **When** it executes, **Then** no duplicate email.

---

## 5. Phase 3 (P2) payments

### AC-076 · M-PESA STK
- **Given** a valid Kenyan phone, **When** STK is initiated, **Then** a `pending` payment with `CheckoutRequestID` exists.
- **Given** a verified callback with the correct amount, **When** received, **Then** payment is `paid` and the receipt is stored.
- **Given** a forged callback, **When** received, **Then** it is rejected and logged.
- **Given** a callback for an already-paid payment, **When** repeated, **Then** it is idempotent (single record).

### AC-078 · Deposits
- **Given** a 50 % deposit rule (OD-03), **When** a deposit is paid, **Then** `paid = 50 %`, `balance = 50 %`.
- **Given** a full payment, **When** recorded, **Then** balance is 0.

### AC-086 · Cash recording
- **Given** a receptionist and an amount, **When** recorded, **Then** a `cash` payment exists with actor and timestamp.
- **Given** no actor, **When** posted, **Then** 400.

### AC-095 · Payments admin
- **Given** a manager, **When** a refund is issued, **Then** a `refunded` record is added and the original remains.
- **Given** a receptionist, **When** attempting a refund, **Then** 403.

---

## 6. Non-functional acceptance

| ID | Criterion |
|---|---|
| NFR-001 | Lighthouse mobile p75 LCP ≤ 2.5 s on `/book`. |
| NFR-011 | axe-core: zero serious/critical on `/`, `/services/[id]`, `/book`, `/dashboard`, `/admin/bookings`, `/auth/login`. |
| NFR-020 | At 375 px, admin tables render as cards; no horizontal scroll. |
| NFR-082 | Parallel-confirm test exists and passes. |
| NFR-086 | Typecheck + lint + test + build all green in CI. |
| NFR-091 | `/services/[id]` HTML contains the service name without JS. |

---

## 7. Test matrix (existing suites → rules)

| Suite | Covers |
|---|---|
| `tests/domain.test.ts` | BR-025, BR-035, BR-048, BR-050 |
| `tests/validation.test.ts` | BR-006, BR-041, BR-048, BR-091 |
| `tests/booking.service.test.ts` | BR-003, BR-018–BR-027, BR-032 |
| `tests/api.booking.test.ts` | BR-021–BR-023, BR-090 |
| `tests/api.admin.bookings.test.ts` | BR-072, BR-090 |
| `tests/infra.repo.test.ts` | BR-026, BR-042, BR-059 |
| `tests/authService.test.ts` | BR-005, BR-008 |
| `tests/profile.service.test.ts` | BR-008, BR-009 |
| `tests/csrf.test.ts` | BR-093 |
| `tests/safeRedirect.test.ts` | BR-005 |
| `tests/errorMapper.test.ts` | BR-091, NFR-070 |
| `tests/api.test.ts` | NFR-070, NFR-074 |

**Gap to close in Phase 1:** no test currently proves parallel confirms (NFR-082) or the `completed`/`no_show` transitions (BR-035).

---

## 8. Release gates

| Gate | Requirement |
|---|---|
| G1 | All P0 `AC-###` pass. |
| G2 | All P0 `BR-###` have at least one automated test. |
| G3 | NFR-001/011/082/086/091 verified. |
| G4 | No OD value hard-coded (read from config). |
| G5 | Rollback plan documented for the release. |
| G6 | `docs/product/` updated if scope changed. |