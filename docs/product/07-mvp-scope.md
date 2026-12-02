# 07 — MVP Scope Definition

> **Definition of the MVP:** a single-branch spa can publish its services online and a customer can complete the **entire core booking lifecycle** — discover → book → manage → cancel — with staff able to run daily operations, and with the data model ready to accept payments, rooms and staff logins later **without migration pain**.
> **Explicitly not in the MVP:** online payments, rooms/resources, staff logins, reviews, loyalty, SMS/WhatsApp, multi-branch.

---

## 1. MVP boundary at a glance

| In MVP | Postponed |
|---|---|
| Public catalogue + service detail | Search/filter/sort (P1) |
| Email/password + Google OAuth auth | Staff logins, RBAC beyond admin |
| 4-step booking with 30 s hold | Reschedule, recurring, waitlist |
| Confirm, cancel, history, upcoming | Reviews, favourites, packages |
| Admin: services, therapists, schedule, bookings | Calendar view, customers, audit log |
| Transactional email (4 templates) | Reminders, SMS, WhatsApp |
| Business settings (free text) | Structured hours, cancellation policy UI |
| KES price display | M-PESA, deposits, refunds, invoices |
| 3 dashboard counters | Full reporting |
| Zod, CSRF, rate limit, error mapping | Backups automation, health check |

---

## 2. In-scope features, with justification

### 2.1 Discovery & identity

| Feature | Why necessary | If excluded | Dependencies | Implementation notes | Acceptance |
|---|---|---|---|---|---|
| FR-001 catalogue `[BUILT]` | The product is a booking platform; without a list there is nothing to book. | No entry point to the business. | — | Public, server-rendered for SEO (NFR-091). | AC-001 |
| FR-003 service detail `[BUILT]` | Customers need duration, price and description before committing. | Booking is guesswork; support load rises. | FR-001 | Handle missing image/therapists gracefully. | AC-003 |
| FR-007 registration `[BUILT]` | Identity is required to own a booking and prevent abuse. | No booking ownership, no history. | — | Rate limited; generic errors. | AC-007 |
| FR-008 login/logout `[BUILT]` | Returning customers must retrieve bookings. | Every visit is anonymous. | FR-007 | Safe `next` handling. | AC-008 |
| FR-009 reset `[BUILT]` | Password lockout is the top support ticket. | Manual resets by admin. | FR-008 | No enumeration. | AC-009 |
| FR-012 profile `[BUILT]` | Name/phone needed for staff to deliver and contact. | Staff cannot identify or reach the customer. | FR-008 | 2 MB avatar cap. | AC-012 |

### 2.2 Booking lifecycle

| Feature | Why necessary | If excluded | Dependencies | Implementation notes | Acceptance |
|---|---|---|---|---|---|
| FR-027 service step `[BUILT]` | First wizard decision. | No booking flow. | FR-001 | One service per booking in MVP. | AC-027 |
| FR-028 therapist step `[BUILT]` | Spa sells *with* a therapist. | No assignment model. | FR-049 | Empty state when none. | AC-028 |
| FR-029 date/time `[BUILT]` | Core of scheduling. | — | FR-030 | Disable past slots. | AC-029 |
| FR-030 availability `[BUILT]` | Prevents impossible bookings. | Double-booking, complaints. | FR-037, FR-054 | Single-date requests. | AC-030 |
| FR-031 hold `[BUILT]` | Converts intent into a reservation. | Two users race. | FR-030 | 30 s, ownership tracked. | AC-031 |
| FR-032 confirm `[BUILT]` | Creates the record of truth. | No booking exists. | FR-031 | Atomic; email best-effort. | AC-032 |
| FR-033 reference `[BUILT]` | Staff and customer need a shared handle. | "Which booking?" support calls. | FR-032 | Unique. | AC-033 |
| FR-034/035 concurrency `[BUILT]` | Money/reputation depend on no double-booking. | Overlapping appointments. | FR-031 | DB-level guarantee. | AC-034/035 |
| FR-042 status lifecycle `[PARTIAL]` | Legal/operational clarity on what happened. | Ambiguous "is it cancelled?" | FR-032 | Extend to `completed`/`no_show` in MVP. | AC-042 |
| FR-018 cancel `[BUILT]` | Customers' plans change; a phone call is worse. | Manual cancellations, errors. | FR-032 | Deadline enforced (OD-01). | AC-018 |

### 2.3 Staff & service administration

| Feature | Why necessary | If excluded | Dependencies | Implementation notes | Acceptance |
|---|---|---|---|---|---|
| FR-048/049/050 therapists `[BUILT]` | Services are delivered by named people. | Cannot operate the spa. | — | Soft deactivation. | AC-048/049/050 |
| FR-059/061/062/065 services `[BUILT]` | Catalogue must be maintainable by staff. | Developer needed for every price change. | — | Zod ranges. | AC-059/061/062/065 |
| FR-089 admin bookings `[BUILT]` | Staff must see and manage the day. | No operational control. | FR-032 | Card list on mobile. | AC-089 |
| FR-097 settings `[BUILT]` | Contact details and map must be editable. | Wrong info published. | — | Public vs. private fields. | AC-097 |
| FR-128/129/131 security `[BUILT]` | Non-negotiable for a public booking app. | Data breach, fraud. | FR-052 | Server-side only. | AC-128/129/131 |

### 2.4 Notifications

| Feature | Why necessary | If excluded | Dependencies | Implementation notes | Acceptance |
|---|---|---|---|---|---|
| FR-103 confirmation `[BUILT]` | Reduces no-shows and "did it work?" calls. | Customers unsure. | FR-032 | Best-effort. | AC-103 |
| FR-104 cancellation `[BUILT]` | Closes the loop. | Confusion at reception. | FR-018 | — | AC-104 |
| FR-105 admin alert `[BUILT]` | Staff need to prepare. | Walk-in chaos. | FR-032 | — | AC-105 |

---

## 3. MVP feature count

| Area | MVP features |
|---|---|
| A. Customer | 6 (FR-001, 003, 007, 008, 009, 012) |
| B. Booking | 11 (FR-027–035, 042, 018) |
| C. Staff | 3 (FR-048, 049, 050) |
| D. Services | 4 (FR-059, 061, 062, 065) |
| G. Admin | 4 (FR-089, FR-091, FR-092, FR-097) |
| H. Notifications | 3 (FR-103, 104, 105) |
| K. Platform | 3 (FR-128, 129, 131) |
| **Total** | **~34 features, of which ~31 already `[BUILT]`** |

**MVP is therefore mostly a hardening exercise, not a build:** finish FR-042 (add `completed`/`no_show`), close the P0 gaps, and verify NFR gates.

---

## 4. Explicitly postponed (with rationale)

| Postponed | Reason | Trigger to revisit |
|---|---|---|
| Online payments / M-PESA (FR-076–087) | Adds a regulated dependency, reconciliation and refund handling. The spa can take cash/transfer at the desk in MVP. | >30 % of bookings are phone bookings, or card is requested. |
| Rooms & resources (FR-071–075) | A single-branch spa with 2–4 rooms can manage allocation mentally. Modelling adds an allocation engine and exclusion constraints. | More than ~5 rooms, or frequent allocation conflicts. |
| Staff logins / RBAC (FR-051, FR-052) | With one operator, `admin` suffices. RBAC is a cross-cutting change touching every route. | A second person needs access, or reception must take payments. |
| Reschedule (FR-019) | Cancel + rebook covers the need in MVP. Reschedule requires a new transaction and careful rollback. | Support volume of "please move my booking" exceeds ~5/week. |
| Structured hours & buffers (FR-036, FR-037, FR-098) | Free-text hours and implicit 0 buffers are adequate at low volume; structured modelling changes availability logic. | Slots are being created manually more than weekly. |
| Reminders (FR-108) | Email confirmation already reduces no-shows; reminders need a scheduler and idempotency. | No-show rate exceeds ~10 %. |
| Reviews, favourites, packages, gift cards (FR-021–025) | Marketing features with no operational necessity; each adds a table and a moderation surface. | Marketing is the growth constraint. |
| Walk-in (FR-039), no-show (FR-041) | Reception can use the admin booking screen; no-show can be inferred. | Front desk becomes a distinct role. |
| Reporting beyond 3 counters (FR-120–127) | Manual counting is fine at MVP volume; reporting needs a data model decision (operational vs. warehouse). | Owner asks "which service makes money?" |
| Search/filter/sort (FR-004–006) | With < 30 services, browsing is sufficient. | Catalogue exceeds ~30 services. |
| Audit log (FR-100) | Valuable but not blocking with one operator. | More than one admin, or payments land. |
| Backups, health, privacy tooling (FR-133, FR-134, FR-136) | Important, but Supabase's managed backups partially cover MVP. | Production launch for real customers. |
| Multi-branch (FR-137) | Premature; every query would need scoping. | A second location is signed. |

---

## 5. MVP acceptance (release gate)

The MVP ships when **all** hold:

1. A guest can complete JR-1 and JR-3 end-to-end on a 360 px viewport.
2. A customer can complete JR-2, JR-5 and see history (JR-3 postcondition).
3. An admin can complete JR-8 and JR-9.
4. Two parallel confirms on one slot yield exactly one 201 and one 409 (NFR-082).
5. `npm run typecheck`, `npm run lint`, `CI=1 npm test`, `npm run build` all pass (NFR-086).
6. axe-core reports zero serious/critical on the 6 core screens (NFR-085).
7. p75 LCP ≤ 2.5 s on the booking route (NFR-001).
8. No P0 rule (BR-###) is enforced only in the UI.

---

## 6. What "done" looks like for the business

- The spa can publish a price change in under a minute, without a developer.
- A customer can book at 22:00 without calling.
- Reception starts the day from one screen listing today's appointments.
- No double-bookings, ever, under concurrent load.
- When the owner wants payments, the `payments` table and `payment_status` can be added without touching the booking core.