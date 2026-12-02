# 06 — User Journey Documentation

> **Format:** each journey lists actors, preconditions, a numbered main flow, alternate flows, validation failures, exceptional scenarios, and the screens/APIs touched.
> **Rule refs** point to `05`. **Feature refs** point to `01`/`02`.

---

## JR-1 · Guest discovers a service

**Actors:** Guest · **Preconditions:** none · **Features:** FR-001, FR-003, FR-002, FR-004, FR-005

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Guest lands on `/` | `app/page.tsx` (featured services) |
| 2 | Guest browses `/services` | `GET /api/services` |
| 3 | Guest filters by category / price / duration *(P1)* | `GET /api/services?category=&minPrice=` |
| 4 | Guest opens a service | `/services/[id]` |
| 5 | Guest reads description, gallery, duration, price, therapists | `GET /api/services/[id]` |
| 6 | Guest clicks "Book now" | → `/book` (wizard step 1) |

**Alternate flows**
- No services match the filter → empty state with "clear filters".
- Service has no image → placeholder, never a broken image.
- Service has no assigned therapists → detail page renders; booking shows an empty state at step 2.

**Validation failures:** malformed `id` → 404 page. Invalid filter bounds → 400 and filters reset.

**Exceptional scenarios:** service deactivated between listing and detail → 404. Slow catalogue → skeleton, then content (no layout shift).

---

## JR-2 · Customer registers and logs in

**Actors:** Guest → Customer · **Features:** FR-007, FR-008, FR-009, FR-014

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Guest clicks "Sign in" → "Create account" | `/auth/register` |
| 2 | Submits name, email, password, confirm, optional phone | `POST /api/auth/register` |
| 3 | Account + profile created; session set | trigger `handle_new_user` |
| 4 | Redirected to `next` or `/dashboard` | `resolveSafeRedirectPath` |

**Alternate flows**
- Returning user → `/auth/login` → session → `next`.
- Forgot password → `/auth/reset-password` → email link → `/auth/reset-password/confirm`.
- OAuth (Google) → `/auth/callback` → profile ensured → `next`.
- Magic link → same callback path.

**Validation failures:** weak password → inline error; mismatched confirmation → inline error; email already registered → generic "unable to register" message; rate limit → 429 with retry time.

**Exceptional scenarios:** Supabase email limit hit → register returns an error and the user is told to use Google sign-in (documented in `AGENTS.md`). Session cookie not refreshed → bounce to login (fixed by middleware `res` propagation).

---

## JR-3 · Customer books an appointment

**Actors:** Customer · **Preconditions:** authenticated with profile · **Features:** FR-027–FR-035

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Select service | `POST /api/booking/availability` later |
| 2 | Select therapist (assigned + active) | `GET /api/services/[id]/therapists` |
| 3 | Pick date → slots load | `POST /api/booking/availability` |
| 4 | Pick slot → 30 s hold | `POST /api/booking/lock` |
| 5 | Add optional notes, accept terms | — |
| 6 | Confirm | `POST /api/booking/confirm` |
| 7 | Success screen with reference; redirect to dashboard | `GET /api/booking` (dashboard) |

**Alternate flows**
- No therapists for the service → step 2 empty state, back to step 1.
- No slots on the chosen date → message + next-date suggestion.
- Hold expires while on step 4 (30 s) → confirm returns 409, wizard returns to step 3 and re-fetches.

**Validation failures**
- Therapist not assigned → 400 `THERAPIST_NOT_ASSIGNED`.
- Slot taken at lock → 409 `SLOT_TAKEN`.
- Slot taken at confirm → 409, no booking, no charge.
- Session expired → 401 → `/auth/login?next=/book`; profile gap → 403 → `/auth/setup`.
- Notes > 1000 chars → 400.

**Exceptional scenarios:** email provider down → booking still confirmed, email queued/skipped with log. Double-click confirm → second request 409, one booking only. Tab closed mid-hold → lock expires, slot returns to the pool.

---

## JR-4 · Customer reschedules an appointment

**Actors:** Customer · **Preconditions:** confirmed booking, outside deadline · **Features:** FR-019

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Open booking → "Reschedule" | `/dashboard` |
| 2 | Availability loads **excluding own slot** | `POST /api/booking/availability` |
| 3 | Select new slot | — |
| 4 | Confirm move | `POST /api/booking/[id]/reschedule` |
| 5 | Success; old slot released, new consumed | — |
| 6 | Reschedule email sent | FR-107 |

**Alternate flows:** customer wants the same slot → treated as no-op success. Customer wants a different therapist → requires re-running step 2 of the wizard (new availability).

**Validation failures:** new slot taken → 409, booking unchanged. Inside deadline → 403 per OD-01. Invalid booking id / not owner → 404.

**Exceptional scenarios:** failure after partial update → transaction rollback, old slot still booked, user informed. Email failure → reschedule still succeeds.

---

## JR-5 · Customer cancels an appointment

**Actors:** Customer · **Features:** FR-018, FR-104, FR-106

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Open booking → "Cancel" | `/dashboard` |
| 2 | Confirm dialog (destructive styling, focus trap) | `ConfirmDialog` |
| 3 | Cancel request | `DELETE /api/booking/[id]` |
| 4 | Status → `cancelled`; slot reopened | — |
| 5 | Cancellation email; late → manager alert | FR-104, FR-106 |

**Alternate flows:** already cancelled → 200 idempotent. Admin cancels on behalf → same path with audit entry.

**Validation failures:** inside deadline → 403 `LATE_CANCELLATION` with policy text and contact option. Not owner → 404.

**Exceptional scenarios:** slot was manually reopened by staff → cancel still succeeds, no double-free. Email down → cancellation succeeds.

---

## JR-6 · Staff manage their schedule

**Actors:** Therapist (Phase 2) · **Features:** FR-056, FR-037, FR-055

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Therapist logs in | `/auth/login` |
| 2 | Sees own day/week agenda | `/staff/schedule` |
| 3 | Views appointment detail (own only) | `GET /api/staff/bookings` |
| 4 | Requests leave | `/staff/leave` |
| 5 | Manager approves → availability updates | FR-055 |

**Alternate flows:** no appointments → empty state. Leave request pending → shown as pending, availability unchanged until approved.

**Validation failures:** leave in the past → 400. Overlapping leave → merged/rejected with message.

**Exceptional scenarios:** leave approved after customers booked → affected customers notified and offered reschedule (FR-055). Therapist cannot see other therapists' data (BR-046).

---

## JR-7 · Receptionist creates a walk-in booking

**Actors:** Receptionist · **Features:** FR-039, FR-086

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Select "New walk-in" | `/admin/bookings/new` |
| 2 | Find existing customer by phone/name, or enter guest name + phone | `GET /api/admin/customers?q=` |
| 3 | Pick service + therapist | — |
| 4 | Pick slot (today, `MIN_NOTICE` waived) | `POST /api/booking/availability` |
| 5 | Confirm → booking with `channel = walk_in` | `POST /api/admin/bookings` |
| 6 | Take payment (cash or M-PESA) | FR-086 / FR-076 |

**Alternate flows:** customer has no account → guest record created with phone only. Card declined → booking remains, payment marked failed, retry.

**Validation failures:** slot just taken by an online customer → 409, pick another. Missing phone for guest → 400.

**Exceptional scenarios:** two receptionists at once → slot lock prevents double allocation. Payment taken but booking insert fails → alert manager, reconcile manually (no silent loss).

---

## JR-8 · Administrator manages services

**Actors:** Admin · **Features:** FR-092, FR-059, FR-064, FR-060

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Open `/admin/services` | list |
| 2 | Create/edit service (name, category, duration, price, description) | `POST/PUT /api/admin/services` |
| 3 | Upload/reorder images (≤ 8) | `/api/admin/services/[id]/images` |
| 4 | Activate/deactivate | `PUT` with `is_active` |
| 5 | Assign therapists | `PUT` with `therapistIds` |
| 6 | Audit entry written | FR-100 |

**Alternate flows:** deactivate a service with future bookings → allowed; existing bookings keep snapshot (BR-010). Delete image → removed from gallery.

**Validation failures:** duration < 15 or > 600 → 400. Price negative → 400. 9th image → 400. Duplicate name → warning (not blocked, unless uniqueness is required).

**Exceptional scenarios:** upload fails → inline error, form retains values. Service deactivated while a customer is mid-booking → confirm re-validates (BR-001) and fails gracefully.

---

## JR-9 · Administrator manages staff

**Actors:** Admin · **Features:** FR-091, FR-048, FR-049, FR-050

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Open `/admin/therapists` | list |
| 2 | Create therapist (name, title, photo, bio) | `POST /api/admin/therapists` |
| 3 | Assign services | `PUT` with `serviceIds` |
| 4 | Activate/deactivate | `PUT` with `is_active` |
| 5 | Set working hours *(P1)* | FR-054 |

**Alternate flows:** deactivate therapist with future bookings → allowed; bookings keep therapist snapshot; new bookings exclude them.

**Validation failures:** invalid photo URL → 400. Name too short → 400.

**Exceptional scenarios:** therapist deactivated mid-day → their remaining slots removed from availability; reception informed.

---

## JR-10 · Administrator handles payments

**Actors:** Admin / Receptionist · **Features:** FR-076–FR-082, FR-086, FR-095

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Open a booking → Payments tab | `/admin/bookings/[id]` |
| 2 | Record cash payment | `POST /api/admin/payments` |
| 3 | Or send M-PESA STK push | `POST /api/payments/mpesa/initiate` |
| 4 | Customer approves on phone | — |
| 5 | Callback verified → `paid`, receipt stored | `POST /api/payments/mpesa/callback` |
| 6 | Receipt printed / re-sent | FR-082 |
| 7 | Refund (manager+) with reason | FR-080 |

**Alternate flows:** STK timeout → `failed`, retry. Customer pays but callback delayed → pending, reconciled later. Partial payment → balance outstanding (FR-083).

**Validation failures:** phone invalid → 400. Amount ≠ server price → rejected. Forged callback → rejected (BR-061). Refund by receptionist → 403.

**Exceptional scenarios:** duplicate callback → idempotent, single payment record. Provider outage → queue and reconcile; never mark paid without verification.

---

## JR-11 · Administrator reviews business performance

**Actors:** Manager / Admin · **Features:** FR-102, FR-120–FR-127

| # | Step | Screen / API |
|---|------|--------------|
| 1 | Open `/admin/reports` | — |
| 2 | Choose period (week/month/quarter) | — |
| 3 | View bookings, revenue, utilisation, cancellations | `GET /api/admin/reports?from=&to=` |
| 4 | Filter by therapist / service | — |
| 5 | Export CSV / PDF | FR-102 |
| 6 | Schedule recurring email *(P3)* | FR-127 |

**Alternate flows:** no data in range → empty state with guidance. Large range → p95 ≤ 2 s (NFR-008) or async export.

**Validation failures:** `from > to` → 400. Range > 24 months → 400.

**Exceptional scenarios:** report query slow → cached/aggregated table (Phase 4). Therapist views own numbers only (BR-046).

---

## Journey coverage check

| Journey | Features exercised | Rules exercised |
|---|---|---|
| JR-1 | FR-001/002/003/004/005 | BR-001, BR-002, BR-004 |
| JR-2 | FR-007/008/009/014 | BR-005–BR-008 |
| JR-3 | FR-027–FR-035 | BR-018–BR-027 |
| JR-4 | FR-019 | BR-013 |
| JR-5 | FR-018 | BR-011, BR-012 |
| JR-6 | FR-056, FR-037 | BR-029, BR-030, BR-046 |
| JR-7 | FR-039, FR-086 | BR-032, BR-069 |
| JR-8 | FR-092, FR-059 | BR-048–BR-053 |
| JR-9 | FR-091, FR-048 | BR-041–BR-043 |
| JR-10 | FR-076–FR-082 | BR-061–BR-070 |
| JR-11 | FR-102, FR-120–FR-127 | BR-074 |