# 02 — Functional Requirements Specification

> **Scope:** detailed behaviour for the features that matter most (all P0, plus P1 features that change the booking lifecycle). Each requirement is written so it can be implemented and tested without further clarification.
> **Rule references** point to `05-business-rules-catalogue.md`. **Acceptance criteria** live in `12-acceptance-criteria.md` under the same number.
> **Priority/complexity** are as scored in `08-prioritization-matrix.md`.

---

## 1. Actors

| Actor | Definition |
|---|---|
| **Guest** | Unauthenticated visitor. |
| **Customer** | Authenticated user with `profiles.role = 'customer'`. |
| **Therapist** | Staff member assigned to services; may or may not have a login (Phase 1: no login). |
| **Receptionist** | Staff login with booking + customer + payment duties, no configuration rights. |
| **Manager** | Receptionist rights plus reporting, promotions and staff scheduling. |
| **Admin** | Full configuration, security and data rights. |
| **System** | Automated behaviour (cron, background jobs, payment callbacks). |

---

## 2. Customer authentication & profile

### FR-007 · Customer registration `[BUILT]`
**Actors:** Guest · **Priority:** P0 · **Rules:** BR-005, BR-006

**Preconditions:** Guest is not authenticated. Email is not already registered.

**Main flow**
1. Guest opens `/auth/register`.
2. Guest submits name, email, password, confirm password, optional phone.
3. System validates with `registerSchema` (password policy: min 8 chars, letter + number).
4. System creates the Supabase auth user; a `profiles` row is created by the `handle_new_user` trigger.
5. System signs the user in and redirects to `next` (safe path) or `/dashboard`.

**Alternate flows**
- Email already registered → 409/400 with "already registered", no enumeration of other accounts.
- Weak password → inline field error, no request sent.
- Rate limit exceeded → 429 with retry guidance.

**Postconditions:** Session active; profile row exists with role `customer`.

**Data touched:** `auth.users`, `profiles`.

### FR-008 · Login / logout `[BUILT]`
**Actors:** Guest, Customer · **Priority:** P0 · **Rules:** BR-005

**Main flow**
1. Guest submits email + password at `/auth/login`.
2. Rate limit check (`login:<ip>`, 10 per 15 min).
3. Credentials verified; session cookies set.
4. Redirect to `resolveSafeRedirectPath(next)` or `/dashboard`.

**Alternate flows**
- Invalid credentials → generic 401 (no account enumeration).
- `next` is external or malformed → fallback to `/dashboard` (BR-005).
- No profile row → `/auth/setup` (FR-014).
- Redis unavailable → rate limiting degrades open, login proceeds.

**Postconditions:** Session cookie present; middleware allows protected routes.

### FR-009 · Password reset `[BUILT]`
**Actors:** Guest · **Priority:** P0 · **Rules:** BR-005

**Main flow:** request email → always 200 generic response → emailed single-use link → confirm page → new password validated by policy → redirect to login.

**Alternate flows:** expired/used token → inline error; rate limit → 429.

### FR-012 · Profile management `[BUILT]`
**Actors:** Customer · **Priority:** P0 · **Rules:** BR-008

**Main flow:** `GET /api/profile` returns `id, name, phone, role`; `PATCH` updates name/phone/avatar with `profileUpdateSchema`.

**Validation:** name 2–100 chars; phone ≤ 32 chars; avatar upload ≤ 2 MB, JPEG/PNG/WebP only.

**Postconditions:** Updated values persisted; navbar reflects new name/avatar.

### FR-014 · Profile setup `[BUILT]`
**Actors:** Customer · **Priority:** P1 · **Rules:** BR-008

Authenticated user without a profile row is treated as a **profile gap**, not an auth failure: redirect mode → `/auth/setup`; API mode → 403 `PROFILE_MISSING`. Setup creates the missing row.

---

## 3. Service discovery

### FR-001 / FR-003 · Catalogue & detail `[BUILT]`
**Actors:** Guest · **Priority:** P0 · **Rules:** BR-001, BR-003

**Main flow**
1. `GET /` and `/services` list active services ordered by featured/updated.
2. Each card shows image, name, category, duration, price (KES, `en-KE`).
3. `/services/[id]` shows description, gallery, duration, price, assigned active therapists and a "Book now" CTA to `/book`.

**Alternate flows**
- Service inactive or missing → 404 (`not-found.tsx`).
- No image → neutral placeholder (never a broken image icon).
- No therapists assigned → detail page still renders; booking step 2 shows an empty state.

### FR-002 / FR-060 · Categories `[PARTIAL]`
**Actors:** Guest, Admin · **Priority:** P1 · **Rules:** BR-002

`category` becomes a managed entity (`service_categories`) with name, slug, sort order and active flag. Services reference `category_id`. Legacy free-text values are migrated once and the old column dropped. Admin gets CRUD (FR-093); guest gets grouped navigation and category filters (FR-005).

### FR-004 · Search `[GAP]`
**Actors:** Guest · **Priority:** P1 · **Rules:** BR-004

`GET /api/services?q=<term>` — case-insensitive match on name, category name and description; trims input; max 100 chars; returns 400 on empty-after-trim only if explicitly requested; empty result renders a helpful empty state with a "clear search" action. Search is combined with filters and sort via query params so results are shareable.

### FR-005 · Filtering `[GAP]`
**Actors:** Guest · **Priority:** P1 · **Rules:** BR-004

Filters: category (multi), price band (`min`/`max`), duration band (`min`/`max`). All filters AND together; invalid bounds (min > max) → 400. Active filters render as removable chips and are reflected in the URL.

---

## 4. Booking lifecycle

### FR-027 → FR-035 · Core booking `[BUILT]`
**Actors:** Customer · **Priority:** P0 · **Rules:** BR-001, BR-003, BR-018–BR-027

**Preconditions:** Authenticated customer with a profile row.

**Main flow**
1. **Step 1 — Service.** `GET /api/services`; customer selects one active service.
2. **Step 2 — Therapist.** `GET /api/services/[id]/therapists`; only active therapists assigned to that service (BR-018).
3. **Step 3 — Date/time.** `POST /api/booking/availability { serviceId, therapistId, date }` returns bookable slots (BR-003, BR-019, BR-020). Customer picks a slot → `POST /api/booking/lock { timeSlotId }` → 30 s hold (BR-021).
4. **Step 4 — Confirm.** `POST /api/booking/confirm { serviceId, therapistId, timeSlotId, notes? }` → atomic slot flip + booking insert + reference code + confirmation email → redirect `/dashboard`.

**Alternate flows**
- Slot taken at lock → 409 `SLOT_TAKEN`, step 3 re-fetches availability, message shown.
- Slot taken at confirm → 409, no booking created, slot state unchanged (BR-027).
- Therapist not assigned to service → 400 `THERAPIST_NOT_ASSIGNED`.
- Session expired mid-flow → 401 → `/auth/login`; profile gap → 403 → `/auth/setup`.
- Email failure → booking still succeeds (non-fatal, logged).

**Postconditions:** `bookings` row with status `confirmed`; `time_slots.is_available = false`; `locked_by` cleared; confirmation email queued.

**Data touched:** `services`, `therapists`, `therapist_service`, `time_slots`, `bookings`.

### FR-029 / FR-030 · Availability `[BUILT]`
**Actors:** Customer · **Priority:** P0 · **Rules:** BR-003, BR-019, BR-020

**Algorithm (normative)**
1. Reject if `serviceId` or `date` missing → 400.
2. Reject if `therapistId` missing → 400 `THERAPIST_REQUIRED`.
3. Verify therapist is assigned to service → else 400 `THERAPIST_NOT_ASSIGNED`.
4. Load slots for therapist where `start_time` within the local calendar day.
5. Keep a slot only if **all** hold: `is_available = true`; (`locked_until` null or ≤ now) **or** `locked_by = current user`; `start_time > now + MIN_NOTICE` (OD-05); slot falls inside opening hours (FR-098); therapist not on leave (FR-055); service permitted on that weekday (FR-070).
6. Return `{ id, start_time, end_time }[]` sorted by `start_time`.

**Note:** availability is computed per date (not a range) in the current API; the wizard requests one date at a time.

### FR-031 · Slot hold `[BUILT]`
**Actors:** Customer · **Priority:** P0 · **Rules:** BR-021, BR-022

`POST /api/booking/lock` calls `try_lock_slot(slot, lock_until, now, locked_by)` — a `security definer` Postgres function performing a single conditional `UPDATE`. Returns `true` only when the slot is free, its previous lock expired, or the same user already holds it. `LOCK_TIMEOUT_MS = 30_000`. Failure → 409 `SLOT_TAKEN`. Locks expire implicitly (no cron required) because availability treats `locked_until <= now` as free.

### FR-032 · Confirmation `[BUILT]`
**Actors:** Customer · **Priority:** P0 · **Rules:** BR-023, BR-024

1. Validate body (`bookingConfirmSchema`).
2. Re-verify slot ownership (BR-022) — a lock held by another user cannot be confirmed.
3. Atomic `UPDATE time_slots SET is_available = false WHERE id = ? AND is_available = true` → 0 rows → 409.
4. Insert `bookings` (unique index on `time_slot_id` is the final guard, BR-026).
5. On insert failure, best-effort reopen the slot.
6. Generate reference code (BR-025); send confirmation + admin alert (non-fatal).
7. Return 201 with the booking.

### FR-042 · Status lifecycle `[PARTIAL]`
**Actors:** System, Admin · **Priority:** P0 · **Rules:** BR-035

States: `pending` → `confirmed` → `completed` | `cancelled` | `no_show`. `cancelled` and `completed` are terminal. Any transition outside the allowed map is rejected with 409 and no write. Cancellation from `pending` or `confirmed` is allowed subject to BR-011/BR-012.

### FR-018 · Cancellation `[BUILT]`
**Actors:** Customer · **Priority:** P0 · **Rules:** BR-011, BR-012

1. `DELETE /api/booking/[id]` — ownership verified (customer owns booking).
2. Deadline check: `start_time - now >= LATE_CANCELLATION_HOURS` (OD-01, currently 24 h). Breach → 403 `LATE_CANCELLATION` (customer) and a manager alert (FR-106).
3. Status → `cancelled`; slot reopened (`is_available = true`, `locked_until = null`, `locked_by = null`).
4. Cancellation email sent (non-fatal).
5. Idempotent: cancelling an already-cancelled booking returns 200 without side effects.

### FR-019 · Rescheduling `[GAP]`
**Actors:** Customer · **Priority:** P1 · **Rules:** BR-013

**Main flow**
1. Customer opens a confirmed booking → "Reschedule".
2. System loads availability **excluding the booking's own slot** (so the current time shows as free).
3. Customer picks a new slot → `POST /api/booking/[id]/reschedule { timeSlotId }`.
4. System, in one transaction: verify new slot free & owned by customer (lock it), flip old slot to available, update `bookings.time_slot_id`, clear locks, write audit entry.
5. Reschedule email with old + new details.

**Alternate flows**
- New slot taken → 409, old booking untouched.
- Inside cancellation deadline → blocked or allowed per OD-01 (must be decided; recommendation: same deadline as cancellation).
- Any failure after partial work → transaction rollback, old slot still booked.

**Postconditions:** exactly one slot consumed; old slot free; audit entry present.

### FR-036 / FR-067 · Buffers `[GAP]`
**Actors:** Admin · **Priority:** P1 · **Rules:** BR-028

`services.prep_minutes` and `services.cleanup_minutes` (default 0). The **occupied interval** for availability and overlap checks is `[start - prep, end + cleanup]`. Buffers never change the price or the displayed appointment time. Changing a buffer does not retroactively alter existing bookings.

### FR-037 / FR-054 / FR-098 · Hours, breaks, leave `[PARTIAL]`
**Actors:** Admin · **Priority:** P1 · **Rules:** BR-029, BR-030

- `business_hours` — one row per weekday (0–6) with `open_time`, `close_time`, `is_closed`.
- `therapist_availability` — per therapist per weekday, plus break windows.
- `therapist_leave` — date ranges with optional reason.
Availability (FR-030) subtracts all three. All comparisons happen in `Africa/Nairobi` and are stored UTC (BR-037).

### FR-039 · Walk-in booking `[GAP]`
**Actors:** Receptionist · **Priority:** P1 · **Rules:** BR-032

Reception selects customer (existing) or enters name + phone for a guest, then books the same way as FR-027–FR-032 with `created_by = receptionist user id` and `channel = 'walk_in'`. No online-only restriction (e.g. minimum notice) applies. Walk-ins never bypass slot locking or overlap rules.

### FR-041 · No-show `[GAP]`
**Actors:** Receptionist · **Priority:** P1 · **Rules:** BR-034

Mark `no_show` from `confirmed` only, after the appointment start time. Slot remains consumed. Recorded in customer history and counted in FR-124. Reverting a no-show requires manager rights and writes an audit entry.

### FR-043 · Admin booking modification `[PARTIAL]`
**Actors:** Admin · **Priority:** P1 · **Rules:** BR-036

Change therapist/date/notes. Changing therapist or time re-runs availability + overlap validation (BR-007, BR-031) and is atomic. Every change writes an audit entry (FR-100). Customer is notified when the slot changes.

### FR-044 · Time zones `[PARTIAL]`
**Actors:** System · **Priority:** P1 · **Rules:** BR-037

Store `timestamptz` (UTC). Render with `Intl` in `Africa/Nairobi` via `lib/utils/format.ts`. Kenya has no DST, so no ambiguous local times exist today; the rule is documented so that adding a second branch in another time zone does not silently corrupt comparisons.

---

## 5. Staff, services & resources

### FR-048 / FR-049 / FR-050 · Therapist management `[BUILT]`
**Actors:** Admin · **Priority:** P0 · **Rules:** BR-041–BR-043

CRUD with `adminTherapistSchema`; assignment via `PUT /api/admin/therapists` with `serviceIds`; activation via `{ id, is_active }`. Deactivation is soft (`is_active = false`) and never deletes rows, preserving booking history.

### FR-059 / FR-061 / FR-062 / FR-065 · Service management `[BUILT]`
**Actors:** Admin · **Priority:** P0 · **Rules:** BR-048–BR-053

CRUD with `adminServiceSchema` (name 2–120, duration 15–600, price ≥ 0, category ≤ 80, description optional, images ≤ 8). Inactive services disappear from public listings and booking but remain referenced by history.

### FR-071 / FR-073 / FR-074 · Rooms & allocation `[GAP]`
**Actors:** System, Admin · **Priority:** P2 · **Rules:** BR-031, BR-057–BR-059

`resources` (type: room/bed/equipment, capacity, active) and `resource_bookings` (resource_id, booking_id, interval). Allocation runs inside the confirmation transaction: pick a free compatible resource for the occupied interval; none free → 409 `NO_RESOURCE`. Overlap is prevented by a Postgres exclusion constraint or an equivalent serialised check (BR-059).

### FR-076 · M-PESA STK push `[GAP]`
**Actors:** Customer, System · **Priority:** P2 · **Rules:** BR-061

1. Customer chooses "Pay with M-PESA", enters phone (validated `07…`/`+254…`).
2. System requests an STK push via the Daraja API, stores `CheckoutRequestID`.
3. Customer approves on device; Daraja calls the callback URL.
4. Callback verified, receipt stored, payment marked `paid`; booking status recomputed (BR-064).
5. Timeout/failure → `failed`, customer may retry.

**Security:** callback must be verified (never trust client-reported success); amount and phone are server-derived; secrets never reach the client.

### FR-077 / FR-078 · Payment state `[GAP]`
**Actors:** System · **Priority:** P2 · **Rules:** BR-062, BR-063

`payments` table: booking_id, amount, method (`mpesa`|`cash`|`card`), status (`pending`|`paid`|`failed`|`refunded`), provider reference, paid_at. `bookings.payment_status` is a denormalised cache updated in the same transaction. **Payment status never implies completion** (BR-064).

---

## 6. Admin, notifications & platform

### FR-089 · Admin appointment management `[BUILT]`
**Actors:** Admin · **Priority:** P0 · **Rules:** BR-072

List with filters (status, date range, therapist), pagination (`ADMIN_BOOKING_LIMIT = 500`), status update via `PUT /api/admin/bookings` validated by `adminBookingStatusSchema`, responsive card list below `md`.

### FR-097 · Business settings `[BUILT]`
**Actors:** Admin · **Priority:** P0 · **Rules:** BR-075

`GET/PUT /api/settings` over `site_settings` (spa name, tagline, images, story, phone, email, address, opening-hours text, social links, map embed, lat/lng). Free-text opening hours are replaced by structured hours in FR-098.

### FR-100 / FR-132 · Audit log `[GAP]`
**Actors:** System, Admin · **Priority:** P1 · **Rules:** BR-076

Append-only `audit_log(id, actor_id, action, entity_type, entity_id, before, after, created_at, ip)`. Written by the service layer for every mutating admin action; never updated or deleted by the app; readable by admin/manager only.

### FR-103–FR-106 · Transactional email `[BUILT]`
**Actors:** System · **Priority:** P0 · **Rules:** BR-078, BR-079

Templates: booking confirmation, cancellation, admin new-booking, late-cancellation alert. All sends wrapped in try/catch — a failure is logged and never fails the request. Customer email is resolved server-side from `auth.users`, not from client input.

### FR-108 · Reminders `[GAP]`
**Actors:** System · **Priority:** P1 · **Rules:** BR-080

Scheduled job (cron) finds confirmed bookings starting in ~24 h that have not been reminded, sends email, marks `reminded_at`. Idempotent: a booking is reminded at most once per window. Missed runs are safe to re-run.

### FR-128 / FR-129 / FR-131 · Security controls `[BUILT]`
**Actors:** System · **Priority:** P0/P1 · **Rules:** BR-090, BR-091, BR-093

Every protected route calls `requireAdmin()` / `requireCustomer()`; bodies validated by Zod before the service layer; state-changing requests CSRF-checked. UI visibility is never the authorisation control.

### FR-133 · Backup & restore `[GAP]`
**Actors:** Admin · **Priority:** P1 · **Rules:** BR-094

Daily automated Postgres backup, 30-day retention, quarterly restore drill. Targets in `03-non-functional-requirements.md` (NFR-030 series).

### FR-136 · Privacy & export `[GAP]`
**Actors:** Customer, Admin · **Priority:** P2 · **Rules:** BR-095

Customer can request export (JSON) and deletion. Deletion anonymises rather than destroys rows referenced by historical bookings (BR-010, BR-095).

---

## 7. Cross-cutting validation summary

| Area | Validation | Status |
|---|---|---|
| Auth | Zod + Supabase + rate limit | 400 / 401 / 429 |
| Booking confirm | Zod + ownership + atomic update + unique index | 400 / 403 / 409 |
| Availability | Zod date regex + assignment check | 400 |
| Admin writes | Zod admin schemas | 400 |
| Uploads | Type + size + bucket allow-list | 400 / 403 |
| Payments | Server-derived amount, verified callback | 400 / 409 |

All error responses use `{ error, code }` and are mapped by `mapErrorToLegacyHttp()` (see `docs/domain/error-handling.md`).