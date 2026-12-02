# 11 — Risks & Assumptions Register

> **Risk scoring:** Likelihood (L) and Impact (I) each 1–5. **Exposure = L × I**. 15+ = critical, 8–14 = high, 3–7 = medium.
> **Owners:** Product (spa owner) · Eng (engineering lead) · Ops (spa manager).

---

## 1. Risk register

| ID | Risk | L | I | Exp | Owner | Mitigation | Early warning |
|----|------|---|---|-----|-------|------------|----------------|
| RSK-001 | **Double-booking under concurrency** damages trust | 2 | 5 | 10 | Eng | 3-layer defence (BR-021/023/026) + parallel test (NFR-082) | Any 409 spike without a matching retry |
| RSK-002 | **M-PESA integration** blocked by Daraja onboarding or sandbox limits | 4 | 4 | 16 | Product | Start onboarding in Phase 2; feature-flag payments (FR-138); manual recording fallback (FR-086) | No credentials by Phase 3 start |
| RSK-003 | **Email deliverability** (Supabase rate limit / spam) breaks confirmation | 4 | 3 | 12 | Eng | Custom SMTP (Resend) configured; SPF/DKIM; in-app confirmation always shown | 429 `over_email_send_rate_limit` |
| RSK-004 | **Payments without RBAC** → unaudited money handling | 3 | 5 | 15 | Eng | Hard gate: FR-052 before FR-076 | Any payment code merged before RBAC |
| RSK-005 | **Scope creep** into enterprise features (multi-branch, loyalty) | 4 | 4 | 16 | Product | This pack's phase gates; MVP definition in `07` | Features added outside their phase |
| RSK-006 | **Shared admin credentials** at reception | 4 | 4 | 16 | Ops | FR-051/052 in Phase 2; until then, one operator only | More than one person knows the admin password |
| RSK-007 | **No-show / late cancellation** revenue loss | 4 | 3 | 12 | Product | Reminders (FR-108), deposits (FR-078), policy (OD-01/02) | No-show rate > 10 % |
| RSK-008 | **Data loss** (no tested restore) | 2 | 5 | 10 | Eng | FR-133 backups + quarterly drill | No restore evidence in 6 months |
| RSK-009 | **Performance collapse** as catalogue/bookings grow | 3 | 3 | 9 | Eng | Indexes (NFR-009/055), budgets (NFR-001–003) | p95 latency doubling month-on-month |
| RSK-010 | **Accessibility non-compliance** excludes users, legal exposure | 3 | 3 | 9 | Eng | axe-core in CI (NFR-085), keyboard passes | Any serious axe violation merged |
| RSK-011 | **Privacy breach** (phone/email exposure via API) | 2 | 5 | 10 | Eng | Server-side scoping (BR-090), no PII in public payloads | Any customer id in a public response |
| RSK-012 | **Time-zone/DST error** corrupting slots | 2 | 4 | 8 | Eng | UTC storage + `Africa/Nairobi` render (BR-037) | Naive date strings in new code |
| RSK-013 | **Therapist data model too thin** (no hours/leave) → manual workarounds | 4 | 3 | 12 | Product | Phase 2 FR-037/054/055 | Manual slot edits > 1/week |
| RSK-014 | **Single-service limitation** blocks larger bookings | 3 | 3 | 9 | Product | FR-047 in Phase 4; note limitation in UI | Requests for combined treatments |
| RSK-015 | **Key-person dependency** on one developer | 3 | 4 | 12 | Product | Docs in `docs/`, ADRs, no single-file ownership | Only one person can deploy |
| RSK-016 | **Refund/chargeback disputes** without records | 2 | 4 | 8 | Ops | Immutable payment + refund records (BR-065) | Any refund without a reason code |
| RSK-017 | **Provider outage** (Supabase/Resend/Upstash) | 3 | 4 | 12 | Eng | Graceful degradation (NFR-049), status page | Repeated 5xx from one provider |
| RSK-018 | **SEO regression** from client-only rendering | 2 | 3 | 6 | Eng | Server-rendered public pages (NFR-091) | Drop in indexed pages |
| RSK-019 | **Over-permissive CORS/CSRF** on new endpoints | 3 | 4 | 12 | Eng | Central CSRF + origin checks (BR-093) | New route without CSRF |
| RSK-020 | **Multi-branch retrofit** too costly if delayed | 2 | 4 | 8 | Product | Keep `branch_id` out of MVP but avoid hardcoding single-branch assumptions | Any query assuming one location |

---

## 2. Assumptions

| ID | Assumption | Impact if wrong | Validate by |
|----|------------|-----------------|-------------|
| ASM-001 | Single branch, single currency (KES) for the foreseeable future. | Multi-branch (FR-137) becomes urgent. | Owner confirms expansion plans. |
| ASM-002 | Customers book online; staff do not self-serve in MVP. | Phase 2 pulls forward. | Staff count > 2. |
| ASM-003 | One service per appointment in MVP. | FR-047 becomes P1. | Combined-treatment requests. |
| ASM-004 | A single implicit room exists; no resource modelling needed. | FR-071 pulls into Phase 2. | Allocation conflicts. |
| ASM-005 | Email is a sufficient notification channel in MVP. | FR-111 (SMS) pulls forward. | Low email open rates. |
| ASM-006 | Prices are tax-inclusive; no VAT engine needed. | FR-082 expands. | Accountant requirement. |
| ASM-007 | Kenya has no DST; `Africa/Nairobi` = UTC+3 year-round. | BR-037 needs DST handling. | Second branch abroad. |
| ASM-008 | The spa has a M-PESA Paybill/Till by Phase 3. | Payments delayed. | Daraja onboarding. |
| ASM-009 | One operator (owner) is acceptable for MVP reception duties. | FR-051 becomes P0. | Second staff member. |
| ASM-010 | Booking volume stays under ~50/day through Phase 2. | NFR-053/057 pull forward. | Growth beyond forecast. |
| ASM-011 | Customers have smartphones and email. | SMS/WhatsApp priority rises. | Observed device mix. |
| ASM-012 | Supabase managed backups are adequate until Phase 3. | FR-133 becomes P0. | Production launch for real customers. |
| ASM-013 | Therapists are employees, not independent contractors. | Commission (FR-057) model changes. | Contract review. |
| ASM-014 | The brand is "Serenity Spa" with a single location in Kenya. | Localisation/branding work. | Owner confirmation. |
| ASM-015 | No health/medical data is collected in MVP. | Privacy regime (NFR-040) tightens. | Introduction of intake forms. |

---

## 3. Open decisions (business policy not yet set)

| ID | Decision | Recommended default | Rationale | Owner | Blocks | Status |
|----|----------|--------------------|-----------|-------|--------|--------|
| OD-01 | Cancellation deadline | **24 h** before start | Matches existing `LATE_CANCELLATION_HOURS`; common in Kenyan spas. | Product | BR-011, FR-018, FR-099 | Open |
| OD-02 | Late-cancel / no-show consequence | **Record + alert, no fee** in MVP | Fees need payment rails; start with data. | Product | FR-041, BR-034 | Open |
| OD-03 | Deposit requirement | **None** in MVP; 50 % in Phase 3 | Deposits need payments. | Product | FR-078 | Open |
| OD-04 | Booking horizon | **60 days** ahead | Covers holiday demand without huge calendars. | Product | FR-029 | Open |
| OD-05 | Minimum notice | **2 hours** | Lets staff prepare; blocks absurd same-minute bookings. | Product | BR-003 | Open |
| OD-06 | Opening hours | **Mon–Fri 09:00–19:00, Sat–Sun 10:00–18:00** | Current placeholder in `site_settings`. | Product | FR-098 | Open |
| OD-07 | Buffers | **0 min** in MVP, configurable in P1 | Avoid changing availability semantics twice. | Product | FR-036 | Open |
| OD-08 | Tax treatment | **Tax-inclusive**, no engine | Matches current price display. | Product | FR-082 | Open |
| OD-09 | Rounding | **Whole KES** | Kenyan pricing convention. | Product | FR-062 | Open |
| OD-10 | Therapist self-service | **Not in MVP** | RBAC cost. | Product | FR-051 | Open |
| OD-11 | Room modelling | **Not in MVP** | Few rooms. | Product | FR-071 | Open |
| OD-12 | Refund policy | **Manual, case-by-case, recorded** | No automated refunds until Phase 3. | Product | FR-080 | Open |
| OD-13 | Review moderation | **Staff-approved before publishing** | Avoids spam/defamation. | Product | FR-022 | Open |
| OD-14 | Data retention | **7 years** for bookings, 24 months for marketing | Tax vs. minimisation. | Product | NFR-043 | Open |
| OD-15 | Loyalty currency | **Points, 1 point per KES 100** | Simple to explain. | Product | FR-117 | Open |

> **Rule:** no engineer may hard-code an OD value as "the policy". Read it from configuration (FR-138) so a decision change is a config change, not a deploy.

---

## 4. Risk-to-phase mapping

| Phase | Dominant risks | Required mitigations |
|---|---|---|
| 1 MVP | RSK-001, RSK-003, RSK-008, RSK-011 | Concurrency test, SMTP, backups, scoping audit |
| 2 Operations | RSK-004, RSK-006, RSK-013, RSK-015 | RBAC before payments, staff logins, hours model, docs |
| 3 Payments | RSK-002, RSK-004, RSK-016, RSK-017 | Daraja onboarding, RBAC gate, immutable records, degradation |
| 4 BI | RSK-009, RSK-014, RSK-018 | Indexes, multi-service, SSR |
| 5 Scale | RSK-005, RSK-020 | Phase gates, branch scoping |

---

## 5. Assumption review cadence

Review this register **at each phase exit**. Any assumption that has been contradicted by production data must be promoted to a risk or converted into a decision (OD-###) with an owner and a date.