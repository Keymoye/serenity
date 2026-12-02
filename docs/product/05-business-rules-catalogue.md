# 05 — Business Rules Catalogue

> **How to use:** every rule has an **enforcement point** (DB / Service / API / UI) and a **test obligation**. If a rule is only enforced in the UI, it is a defect.
> **Legend:** `DB` = database constraint/trigger · `SVC` = application service · `API` = route validation · `UI` = presentation only (never sufficient alone).
> Rules marked **(OD)** depend on an open decision in `11-risks-assumptions.md`; the stated value is the provisional default.

---

## 1. Availability & slot integrity

| ID | Rule | Enforcement | Test obligation |
|----|------|-------------|-----------------|
| BR-001 | Only **active** services (`is_active = true`) may be booked or listed publicly. | SVC + DB (partial index) | Inactive service rejected at confirm. |
| BR-002 | A service may belong to **at most one** category; category must exist and be active. | DB FK + SVC | Invalid category id → 400. |
| BR-003 | A slot is bookable only if `start_time > now + MIN_NOTICE` **(OD-05: 2 h)** and `start_time` is inside opening hours. | SVC | Past/too-soon slot excluded from availability and rejected at confirm. |
| BR-004 | Search/filter/sort must not mutate results; invalid filter bounds are rejected. | API | `min > max` → 400. |
| BR-005 | Authentication uses Supabase; `next` redirects must pass `resolveSafeRedirectPath` (blocks `//`, `\`, control chars). | API + `lib/utils/safeRedirect` | `//evil.com` → `/dashboard`. |
| BR-006 | Passwords: min 8 chars, at least one letter and one number; never logged. | API (Zod) | Weak password → 400. |
| BR-007 | OAuth/magic-link profile creation is idempotent; a second login must not duplicate the profile. | SVC | Two callbacks → one profile row. |
| BR-008 | A user without a profile row is a **profile gap**, not an auth failure: redirect → `/auth/setup`, API → 403 `PROFILE_MISSING`. | SVC | 403 + setup redirect asserted. |
| BR-009 | Customers can read only their own bookings; lists are ordered by `start_time`. | SVC | Cross-customer id → 404/403. |
| BR-010 | Historical bookings preserve the **service name and price applicable at booking time** (snapshot). | DB (snapshot columns) + SVC | Rename service → old booking unchanged. |
| BR-011 | Cancellation allowed only while `start_time - now >= LATE_CANCELLATION_HOURS` **(OD-01: 24 h)**. | SVC | 23 h before → 403 `LATE_CANCELLATION`. |
| BR-012 | Cancelling an already-cancelled booking is idempotent (200, no side effects). | SVC | Second cancel → 200, no extra email. |
| BR-013 | Reschedule is **atomic**: new slot locked, old slot released, booking updated — or nothing changes. | DB transaction + SVC | Forced failure → old slot still booked. |
| BR-014 | One review per **completed** booking per customer; staff may moderate. | DB unique + SVC | Duplicate review → 409. |
| BR-015 | Gift cards, packages and memberships are **prepaid value**: redemption decrements a balance and never creates negative value. | DB (balance ≥ 0) + SVC | Over-redeem → 409. |
| BR-016 | A promo code is valid only within its window, under its usage cap, and not already used by that customer. | SVC + DB | Expired code → 400. |
| BR-017 | Contact submissions are validated and rate limited; no account required. | API | Invalid email → 400. |
| BR-018 | Only **active therapists assigned to the selected service** appear in booking step 2 and are accepted at confirm. | SVC | Unassigned therapist → 400 `THERAPIST_NOT_ASSIGNED`. |
| BR-019 | Availability is computed per **therapist + local calendar day**, in `Africa/Nairobi`, stored UTC. | SVC | Day boundary 23:59 handled correctly. |
| BR-020 | Availability excludes: booked slots, slots locked by another user, past slots, slots outside hours, leave, service-day restrictions. | SVC | Each exclusion has a test. |
| BR-021 | A slot hold lasts `LOCK_TIMEOUT_MS` (30 s) and is acquired atomically via `try_lock_slot`. | DB function | Two locks → one true, one false. |
| BR-022 | A hold belongs to the user who created it (`locked_by`); only that user may confirm it. | DB function + SVC | Other user confirm → 409. |
| BR-023 | Confirm flips the slot atomically (`UPDATE … WHERE is_available = true`); 0 rows → 409. | DB + SVC | Concurrent confirm → one 201, one 409. |
| BR-024 | A booking insert failure triggers best-effort slot reopen; no orphan locks remain. | SVC | Insert failure → slot available. |
| BR-025 | Reference codes are unique and human-readable (`SS-YYMMDD-XXXXX`). | DB unique + SVC | 1000 codes → no collision. |
| BR-026 | **Unique index on `bookings.time_slot_id`** is the final double-booking guard. | DB | Direct duplicate insert → error. |
| BR-027 | Concurrent confirm attempts must never create two bookings for one slot. | DB + SVC | Parallel test (NFR-082). |
| BR-028 | The **occupied interval** = `[start - prep_minutes, end + cleanup_minutes]`; buffers affect availability, never price. | SVC | 15-min buffer blocks adjacent slot. |
| BR-029 | A therapist may only be booked within their working hours and not during breaks. | SVC | Break overlap → excluded. |
| BR-030 | Approved leave removes availability for the whole date range. | SVC | Leave day → no slots. |
| BR-031 | A booking must be allocated a **free, compatible resource** for its occupied interval. | DB + SVC | No resource → 409 `NO_RESOURCE`. |
| BR-032 | Walk-in bookings obey all slot rules; `MIN_NOTICE` does not apply, and `created_by` is recorded. | SVC | Walk-in 5 min ahead → allowed. |
| BR-033 | Each recurring occurrence is an independent booking with its own slot and status. | SVC | One occurrence cancelled → others unaffected. |
| BR-034 | `no_show` is settable only from `confirmed` and only after `start_time`; the slot stays consumed. | SVC | Early no-show → 409. |
| BR-035 | Status transitions follow the allowed map only; illegal transitions → 409 with no write. | DB constraint + SVC | `completed` → `confirmed` rejected. |
| BR-036 | Any admin change to therapist/time re-runs overlap + availability validation. | SVC | Overlapping change → 409. |
| BR-037 | All timestamps are `timestamptz` UTC; display in `Africa/Nairobi`; no naive local strings. | DB + `lib/utils/format` | Stored value round-trips. |
| BR-038 | Waitlist entries are ordered by join time; notification is best-effort. | SVC | First-in notified first. |
| BR-039 | Internal notes are staff-only and never serialised to customer endpoints. | SVC | Customer response lacks notes. |
| BR-040 | A multi-service appointment's total duration = sum of service durations + buffers; price = sum. | SVC | Combined slot length correct. |

---

## 2. Staff, services & resources

| ID | Rule | Enforcement | Test obligation |
|----|------|-------------|-----------------|
| BR-041 | Therapist `name` 2–120 chars; photo/bio optional; `is_active` defaults true. | API (Zod) | Invalid name → 400. |
| BR-042 | Therapist↔service assignment is many-to-many; inactive services cannot be newly assigned. | DB + SVC | Inactive service assignment → 400. |
| BR-043 | Deactivation is **soft**: history is preserved and the therapist disappears from new bookings only. | SVC | Deactivated therapist absent from step 2. |
| BR-044 | Staff accounts are separate from customer accounts; a user has exactly one role. | DB | Staff login cannot reach customer-only data. |
| BR-045 | Permissions are enforced server-side per role (matrix in `04`); UI hiding is not enforcement. | SVC + API | Receptionist → admin route = 403. |
| BR-046 | A therapist's calendar shows only their own appointments. | SVC | Cross-therapist read denied. |
| BR-047 | Commission = `completed` booking value × therapist rate; cancelled bookings earn nothing. | SVC | Cancelled booking → 0 commission. |
| BR-048 | Service `name` 2–120; `duration_minutes` 15–600; `price` ≥ 0 and ≤ 10000; description optional. | API (Zod) | Out-of-range → 400. |
| BR-049 | Duration is stored in whole minutes and drives slot length. | DB + SVC | 90-min service → 90-min slot. |
| BR-050 | Prices are KES; stored as numeric; rendered via `formatPrice()` (`en-KE`). | SVC + `lib/utils/format` | `2500` → `KSh 2,500`. |
| BR-051 | A promotional price is valid only in its window and reverts automatically. | SVC (+ cron if needed) | After window → base price. |
| BR-052 | Max 8 images per service; ordered by `sort_order`; upload type/size validated. | DB + API | 9th image → 400. |
| BR-053 | Inactive services are excluded from public listings and booking but keep historical references. | SVC | History still renders. |
| BR-054 | A service's required resource type must exist and be active. | SVC | Unknown type → 400. |
| BR-055 | An add-on must reference a parent service and cannot be booked standalone. | SVC | Standalone add-on → 400. |
| BR-056 | A service restricted to certain weekdays is unavailable on other days. | SVC | Sunday-only service hidden Monday. |
| BR-057 | Room `name` unique per branch; inactive rooms are not allocated. | DB unique + SVC | Duplicate name → 409. |
| BR-058 | A resource has a type and capacity ≥ 1. | DB | Capacity 0 → 400. |
| BR-059 | A resource cannot be allocated to overlapping intervals (exclusion constraint or serialised check). | DB | Overlap → 409. |
| BR-060 | A resource under maintenance is not allocated until the window ends. | SVC | Maintenance overlap → 409. |

---

## 3. Payments

| ID | Rule | Enforcement | Test obligation |
|----|------|-------------|-----------------|
| BR-061 | M-PESA STK: phone validated, amount server-derived, callback verified; client-reported success is never trusted. | SVC + provider verification | Forged callback → rejected. |
| BR-062 | Payment status (`pending`/`paid`/`failed`/`refunded`) is independent of booking status. | DB + SVC | Paid ≠ completed. |
| BR-063 | A deposit is a payment record; the balance remains outstanding and is tracked separately. | DB + SVC | Deposit + balance = total. |
| BR-064 | **Payment never implies completion.** A booking completes only via the lifecycle (BR-035). | SVC | Paid booking stays `confirmed`. |
| BR-065 | Refunds are additive records; the original payment is never mutated or deleted. | DB (append-only) | Refund → original intact. |
| BR-066 | Customers see only their own payments. | SVC | Cross-customer → denied. |
| BR-067 | A receipt is immutable once issued and reproducible from stored data. | DB | Re-fetch → identical. |
| BR-068 | Outstanding balance = total − paid − refunded; never negative. | SVC | Overpay → flagged, not negative. |
| BR-069 | Cash payments require actor, amount and timestamp; recorded by reception/manager/admin. | API + SVC | Missing actor → 400. |
| BR-070 | Reconciliation compares recorded payments to provider statement; discrepancies are flagged, not auto-adjusted. | SVC | Mismatch → report entry. |

---

## 4. Platform & security

| ID | Rule | Enforcement | Test obligation |
|----|------|-------------|-----------------|
| BR-071 | Calendar drag/drop mutations re-validate overlap before persisting. | SVC | Invalid drop → 409. |
| BR-072 | Admin booking list is paginated (`ADMIN_BOOKING_LIMIT = 500`). | API | >500 → paginated. |
| BR-073 | Deactivating a customer blocks login but preserves their history. | SVC | Deactivated login → 403. |
| BR-074 | Payment writes require manager+ and are audited. | SVC | Receptionist refund → 403. |
| BR-075 | Settings writes are audited; public settings expose no secrets. | SVC | Response lacks keys. |
| BR-076 | Audit entries are **append-only**; no update/delete path exists in the app. | DB (revoke update/delete) | Direct update → permission error. |
| BR-077 | Admin notification centre marks read per user, not globally. | DB | Two admins → independent read state. |
| BR-078 | All transactional email is best-effort: failure logs, never fails the request. | SVC | SMTP down → 201 still. |
| BR-079 | A late cancellation always produces a manager alert. | SVC | Late cancel → alert row. |
| BR-080 | A reminder is sent at most once per booking per reminder window (`reminded_at`). | DB + SVC | Re-run → no duplicate. |
| BR-081 | Payment failure notification is sent once per attempt. | SVC | Retry → new attempt, new notice. |
| BR-082 | Transactional email is always sent; marketing email requires opt-in. | SVC | Opt-out still gets receipts. |
| BR-083 | SMS/WhatsApp use templates with opt-out; failures degrade to email. | SVC | Gateway down → email fallback. |
| BR-084 | Customer 360 shows aggregate spend and visit count, never other customers' data. | SVC | Leak test. |
| BR-085 | Preferences are per customer and editable by that customer. | SVC | Cross-customer write denied. |
| BR-086 | Internal notes carry author + timestamp and are immutable in the UI. | DB | Edit attempt → 403. |
| BR-087 | Segments are computed from stored data; no PII leaves the system. | SVC | Export contains no PII. |
| BR-088 | Points/membership value is never negative and expires per policy. | DB | Expired points not redeemable. |
| BR-089 | Feedback requests are sent only after `completed` and only once. | SVC | Duplicate request blocked. |
| BR-090 | **Authorisation is server-side and deny-by-default**; every object access verifies ownership or staff role. | SVC + API | Cross-tenant access → 403/404. |
| BR-091 | Every write body is Zod-validated before the service layer; unknown fields rejected where strict. | API | Missing field → 400. |
| BR-092 | Rate limits: auth 10/15 min, booking 20/15 min per IP; fail-open on Redis outage. | API | 11th login → 429. |
| BR-093 | State-changing requests require a valid CSRF token/origin. | API | Missing token → 403. |
| BR-094 | Backups are automated, encrypted, and restore-tested quarterly. | Ops | Drill evidence. |
| BR-095 | Deletion requests anonymise records referenced by history; bookings are retained per tax rule. | SVC | Deleted user → history intact, PII gone. |
| BR-096 | Multi-branch queries are always scoped by `branch_id`; cross-branch access denied. | DB RLS + SVC | Cross-branch read → 0 rows. |

---

## 5. Rule-to-feature trace (abridged)

| Feature | Rules |
|---|---|
| FR-030 availability | BR-003, BR-019, BR-020 |
| FR-031 lock | BR-021, BR-022 |
| FR-032 confirm | BR-022, BR-023, BR-024, BR-026 |
| FR-018 cancel | BR-011, BR-012 |
| FR-019 reschedule | BR-013 |
| FR-042 status | BR-035 |
| FR-076 M-PESA | BR-061, BR-062 |
| FR-100 audit | BR-076 |
| FR-128 authz | BR-090 |

**Total: 96 rules.** Any new feature must cite the rules it satisfies and add tests for each (NFR-080).