# 09 — Product Development Roadmap

> **Principle:** each phase must be **independently shippable and useful**. No phase depends on a later one. Scope grows only when the previous phase is stable in production.
> **Phase naming** matches the brief: 1 Core booking · 2 Operational management · 3 Payments & engagement · 4 Business intelligence & automation · 5 Advanced & multi-branch.

---

## Phase 1 — Core booking MVP

**Goal:** a real customer can discover, book, manage and cancel a service; staff can run the day.
**Duration estimate:** 2–3 weeks (mostly hardening — ~30 of 33 features already exist).

| Work | Features | Notes |
|---|---|---|
| Finish status lifecycle | FR-042 | Add `completed` and `no_show` to the type/DB constraint + transition map (BR-035). |
| Harden concurrency evidence | FR-034, FR-035 | Automated parallel-confirm test (NFR-082). |
| Accessibility pass | NFR-011–015 | axe-core on 6 core screens. |
| Performance budget | NFR-001–003 | Lighthouse on `/book`. |
| Security regression | FR-128/129/131 | Route-by-route authorisation audit. |
| Backups | FR-133 | Enable managed backups + document restore. |
| Policy text | FR-099 (partial) | Publish cancellation policy at booking (value from OD-01). |

**Entry criteria:** repo builds, tests green, single operator identified.
**Exit criteria:** all 8 MVP gates in `07-mvp-scope.md` §5 pass.
**Unlocks:** real usage data → informs Phase 2 prioritisation.

**Explicitly excluded:** payments, rooms, staff logins, reschedule, reminders, reporting.

---

## Phase 2 — Operational management

**Goal:** the spa runs without the owner's constant involvement; availability is modelled, not hand-made.
**Duration estimate:** 4–6 weeks.

| Work | Features | Why now |
|---|---|---|
| Structured hours + buffers | FR-036, FR-037, FR-054, FR-067, FR-098 | Manual slot creation is the first thing to break at volume. |
| Reschedule | FR-019, FR-107 | Highest-value customer request after MVP. |
| Walk-in + no-show | FR-039, FR-041 | Reception becomes a real role. |
| RBAC + staff logins | FR-051, FR-052, FR-132 | Security boundary before payments. |
| Admin calendar | FR-088 | Day-at-a-glance replaces the list. |
| Categories | FR-002, FR-060, FR-093 | Navigation. |
| Reminders | FR-108 | Attack no-shows with data. |
| Audit + notifications | FR-100, FR-101, FR-134, FR-135 | Accountability and ops visibility. |
| Customer 360 | FR-090, FR-113 | Service quality. |

**Entry criteria:** Phase 1 exit met; ≥ 4 weeks of real booking data.
**Exit criteria:** two staff logins in production; zero manual slot edits per week; reschedule used successfully; reminders delivered.
**Unlocks:** trustworthy data for payments (Phase 3) and reporting (Phase 4).

---

## Phase 3 — Payments & customer engagement

**Goal:** money moves online and customers come back.
**Duration estimate:** 5–7 weeks (payments dominate).

| Work | Features | Why now |
|---|---|---|
| Payment foundation | FR-077, FR-138 | `payments` table + feature flag. |
| M-PESA STK | FR-076, FR-079, FR-109 | The Kenyan market expectation. |
| Cash recording + admin | FR-086, FR-095 | Reception parity. |
| Receipts/invoices | FR-081, FR-082 | Accounting. |
| Deposits | FR-078, FR-083 | Reduce no-shows further. |
| Promotions | FR-025, FR-063, FR-084, FR-096 | Campaigns. |
| Reviews | FR-022 | Social proof. |
| Preferences + notes | FR-114, FR-115 | Personalisation. |
| Privacy/export | FR-136 | Compliance before scale. |
| SMS | FR-111 | Reach customers without email. |

**Entry criteria:** Phase 2 exit met; M-PESA Daraja credentials + callback URL ready; refund policy decided (OD-12).
**Exit criteria:** a live payment settled and reconciled; a refund processed; receipt issued.
**Unlocks:** revenue reporting (Phase 4) and loyalty (Phase 4/5).

**Risk gate:** do not start until BR-061/062/064 have automated tests (forged-callback, paid≠completed).

---

## Phase 4 — Business intelligence & automation

**Goal:** the owner makes decisions from data, not memory.
**Duration estimate:** 4–6 weeks.

| Work | Features | Why now |
|---|---|---|
| Operational reports | FR-102, FR-120, FR-121, FR-122, FR-123, FR-124 | Now there is enough data. |
| Rooms & resources | FR-038, FR-071–FR-075 | Only if allocation conflicts appeared. |
| Add-ons / packages | FR-047, FR-068 | Basket growth. |
| Utilisation/performance | FR-058 | Staffing decisions. |
| Scheduled reports | FR-127 | Convenience. |
| Reconciliation | FR-087 | Finance hygiene. |
| Refunds | FR-080 | With payments mature. |

**Entry criteria:** ≥ 3 months of payment + booking data.
**Exit criteria:** owner reviews a weekly report; utilisation known per therapist.
**Unlocks:** retention/loyalty and multi-branch (Phase 5).

---

## Phase 5 — Advanced capabilities & multi-branch

**Goal:** scale beyond one location without re-architecture.
**Duration estimate:** 8–12 weeks, only when a second location is real.

| Work | Features | Why last |
|---|---|---|
| Multi-branch | FR-137 | Touches every query (BR-096). |
| Loyalty / memberships | FR-117, FR-118 | Balance liability. |
| Recurring / waitlist | FR-040, FR-045 | Niche. |
| Segmentation / campaigns | FR-116, FR-119 | Marketing maturity. |
| Retention analytics | FR-125, FR-126 | BI maturity. |
| Gift cards | FR-023, FR-085 | Prepaid liability. |
| WhatsApp | FR-112 | Channel expansion. |

**Entry criteria:** second location signed, or loyalty is a stated growth strategy.
**Exit criteria:** two branches operating on one deployment with branch-scoped data.

---

## Roadmap summary

| Phase | Theme | New features | Rough effort | Gate |
|---|---|---|---|---|
| 1 | Core booking MVP | ~3 new + 30 hardening | 2–3 wk | 8 MVP gates |
| 2 | Operational management | ~20 | 4–6 wk | Staff logins live, no manual slots |
| 3 | Payments & engagement | ~14 | 5–7 wk | Live settled payment |
| 4 | BI & automation | ~12 | 4–6 wk | Weekly report in use |
| 5 | Advanced & multi-branch | ~12 | 8–12 wk | 2 branches live |

## Sequencing rules

1. **Never** start Phase 3 before RBAC (FR-052) ships — payments without a role boundary is an audit failure.
2. **Never** start Phase 5 before Phase 4 — multi-branch multiplies reporting complexity.
3. Rooms (FR-071+) wait for **evidence** of allocation conflicts, not anticipation.
4. Any phase may be paused; the previous phase must remain fully functional.