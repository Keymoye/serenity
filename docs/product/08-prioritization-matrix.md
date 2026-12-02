# 08 — Feature Prioritization Matrix

> **Method:** each feature is scored **Value** (1–5) and **Cost** (1–5, higher = more expensive) for a *single-branch Kenyan spa*. Priority is derived, not asserted:
> **Value ≥ 4 and Cost ≤ 3 → P0/P1** · **Value ≥ 3 → P1/P2** · **Value ≤ 2 or Cost ≥ 4 with Value ≤ 3 → P2/P3**.
> No feature is prioritised because a competitor has it; the justification column states the business reason.

**Scoring rubric**
- **Value 5** = revenue or risk directly · **4** = required to operate · **3** = clear efficiency gain · **2** = nice at scale · **1** = marginal.
- **Cost 1** = hours · **2** = ~1 day · **3** = 2–5 days · **4** = 1–2 weeks · **5** = cross-cutting/epic.

---

## A. Customer-facing

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-001 | Service catalogue `[BUILT]` | 5 | 1 | **P0** | 1 | Product's front door. |
| FR-002 | Categories `[PARTIAL]` | 3 | 2 | **P1** | 2 | Navigation scales past ~12 services. |
| FR-003 | Service detail `[BUILT]` | 5 | 1 | **P0** | 1 | Needed to decide. |
| FR-004 | Search | 2 | 3 | P2 | 2 | Low value under 30 services. |
| FR-005 | Filtering | 2 | 3 | P2 | 2 | Same. |
| FR-006 | Sorting | 1 | 1 | P3 | 2 | Marginal. |
| FR-007 | Registration `[BUILT]` | 5 | 2 | **P0** | 1 | Ownership. |
| FR-008 | Login/logout `[BUILT]` | 5 | 1 | **P0** | 1 | Table stakes. |
| FR-009 | Password reset `[BUILT]` | 4 | 2 | **P0** | 1 | Top support driver. |
| FR-010 | Google OAuth `[BUILT]` | 3 | 2 | **P1** | 1 | Reduces signup friction (already built). |
| FR-011 | Magic link `[BUILT]` | 2 | 2 | P2 | 1 | Email deliverability risk. |
| FR-012 | Profile `[BUILT]` | 4 | 1 | **P0** | 1 | Contactability. |
| FR-013 | Change password `[BUILT]` | 3 | 1 | **P1** | 1 | Cheap. |
| FR-014 | Profile setup `[BUILT]` | 3 | 1 | **P1** | 1 | Prevents dead-ends. |
| FR-015 | Upcoming `[BUILT]` | 4 | 1 | **P0** | 1 | Core utility. |
| FR-016 | History `[BUILT]` | 4 | 1 | **P0** | 1 | Core utility. |
| FR-017 | Booking detail | 3 | 2 | **P1** | 2 | Reduces calls. |
| FR-018 | Cancel `[BUILT]` | 5 | 2 | **P0** | 1 | Plans change. |
| FR-019 | Reschedule | 4 | 4 | **P1** | 2 | High value, real complexity. |
| FR-020 | Therapist profiles | 2 | 2 | P2 | 2 | Marketing. |
| FR-021 | Favourites | 1 | 2 | P3 | 4 | Marginal. |
| FR-022 | Reviews | 3 | 4 | P2 | 3 | Needs moderation. |
| FR-023 | Gift cards | 2 | 4 | P3 | 3 | Prepaid liability. |
| FR-024 | Packages | 2 | 4 | P3 | 3 | Same. |
| FR-025 | Promo codes | 3 | 3 | P2 | 3 | Useful for campaigns. |
| FR-026 | Contact form `[BUILT]` | 3 | 1 | **P1** | 1 | Support channel. |

## B. Booking & appointments

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-027 | Service step `[BUILT]` | 5 | 1 | **P0** | 1 | Flow. |
| FR-028 | Therapist step `[BUILT]` | 5 | 1 | **P0** | 1 | Flow. |
| FR-029 | Date/time `[BUILT]` | 5 | 2 | **P0** | 1 | Flow. |
| FR-030 | Availability `[BUILT]` | 5 | 3 | **P0** | 1 | Correctness. |
| FR-031 | Hold `[BUILT]` | 5 | 3 | **P0** | 1 | Correctness. |
| FR-032 | Confirm `[BUILT]` | 5 | 3 | **P0** | 1 | Record of truth. |
| FR-033 | Reference `[BUILT]` | 4 | 1 | **P0** | 1 | Operations. |
| FR-034 | Double-booking `[BUILT]` | 5 | 3 | **P0** | 1 | Reputation. |
| FR-035 | Concurrency `[BUILT]` | 5 | 3 | **P0** | 1 | Reputation. |
| FR-036 | Buffers | 3 | 2 | **P1** | 2 | Hygiene time. |
| FR-037 | Hours/breaks/leave | 4 | 4 | **P1** | 2 | Manual slots don't scale. |
| FR-038 | Room allocation | 2 | 4 | P2 | 2 | Few rooms. |
| FR-039 | Walk-in | 3 | 2 | **P1** | 2 | Front desk reality. |
| FR-040 | Recurring | 2 | 4 | P3 | 4 | Niche. |
| FR-041 | No-show | 3 | 1 | **P1** | 2 | Cheap, informs policy. |
| FR-042 | Status lifecycle `[PARTIAL]` | 5 | 2 | **P0** | 1 | Legal clarity. |
| FR-043 | Admin modification | 3 | 2 | **P1** | 2 | Ops. |
| FR-044 | Time zones `[PARTIAL]` | 3 | 2 | **P1** | 2 | Correctness. |
| FR-045 | Waitlist | 1 | 4 | P3 | 4 | Niche. |
| FR-046 | Internal notes | 2 | 1 | P2 | 2 | Cheap but low urgency. |
| FR-047 | Multi-service | 3 | 4 | P2 | 3 | Basket size. |

## C. Staff

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-048 | Therapist CRUD `[BUILT]` | 5 | 2 | **P0** | 1 | Operate. |
| FR-049 | Assignment `[BUILT]` | 5 | 2 | **P0** | 1 | Operate. |
| FR-050 | Activate/deactivate `[BUILT]` | 4 | 1 | **P0** | 1 | Operate. |
| FR-051 | Staff logins | 3 | 4 | **P1** | 2 | Needed at 2+ staff. |
| FR-052 | RBAC | 4 | 4 | **P1** | 2 | Security boundary. |
| FR-053 | Specialties | 2 | 1 | P2 | 2 | Marketing. |
| FR-054 | Working hours | 4 | 3 | **P1** | 2 | Availability correctness. |
| FR-055 | Leave | 3 | 2 | P2 | 2 | Depends on 054. |
| FR-056 | Staff calendar | 3 | 2 | **P1** | 2 | Staff autonomy. |
| FR-057 | Commission | 2 | 4 | P3 | 4 | Payroll can be manual. |
| FR-058 | Performance | 3 | 2 | P2 | 4 | Needs data history. |

## D. Services

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-059 | Service CRUD `[BUILT]` | 5 | 2 | **P0** | 1 | Operate. |
| FR-060 | Category mgmt `[PARTIAL]` | 3 | 2 | **P1** | 2 | With FR-002. |
| FR-061 | Duration `[BUILT]` | 5 | 1 | **P0** | 1 | Drives slots. |
| FR-062 | Price `[BUILT]` | 5 | 1 | **P0** | 1 | Revenue. |
| FR-063 | Promotional price | 3 | 2 | P2 | 3 | Campaigns. |
| FR-064 | Images `[BUILT]` | 3 | 2 | **P1** | 1 | Conversion. |
| FR-065 | Active flag `[BUILT]` | 4 | 1 | **P0** | 1 | Operate. |
| FR-066 | Required resources | 1 | 2 | P3 | 2 | Only with rooms. |
| FR-067 | Prep/cleanup | 3 | 1 | **P1** | 2 | Cheap. |
| FR-068 | Add-ons | 3 | 3 | P2 | 3 | Basket size. |
| FR-069 | Packages | 2 | 4 | P3 | 3 | Liability. |
| FR-070 | Restrictions | 2 | 3 | P2 | 2 | Niche. |

## E. Resources

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-071 | Room registry | 2 | 2 | P2 | 2 | Few rooms. |
| FR-072 | Capacity/type | 1 | 2 | P2 | 2 | Speculative. |
| FR-073 | Allocation | 2 | 4 | P2 | 2 | Only if conflicts. |
| FR-074 | Conflict prevention | 2 | 2 | P2 | 2 | With 073. |
| FR-075 | Maintenance | 1 | 2 | P3 | 4 | Rare. |

## F. Payments

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-076 | M-PESA STK | 4 | 4 | **P2** | 3 | Big value, regulated. |
| FR-077 | Payment status | 4 | 2 | **P2** | 3 | Enabler. |
| FR-078 | Deposits | 3 | 3 | **P2** | 3 | Reduces no-shows. |
| FR-079 | Full payment | 3 | 2 | **P2** | 3 | With 076. |
| FR-080 | Refunds | 2 | 3 | P3 | 3 | Manual for now. |
| FR-081 | Payment history | 3 | 2 | P2 | 3 | Trust. |
| FR-082 | Invoices | 3 | 2 | P2 | 3 | Tax/accounting. |
| FR-083 | Balances | 2 | 2 | P3 | 3 | With deposits. |
| FR-084 | Discount at checkout | 3 | 2 | P2 | 3 | With 025. |
| FR-085 | Gift redemption | 1 | 3 | P3 | 4 | With 023. |
| FR-086 | Cash recording | 4 | 1 | **P2** | 3 | Front desk needs it. |
| FR-087 | Reconciliation | 2 | 3 | P3 | 4 | Volume-dependent. |

## G. Admin

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-088 | Calendar | 4 | 4 | **P1** | 2 | Day-at-a-glance. |
| FR-089 | Appointments `[BUILT]` | 5 | 2 | **P0** | 1 | Operate. |
| FR-090 | Customers | 3 | 2 | **P1** | 2 | Service quality. |
| FR-091 | Therapists `[BUILT]` | 5 | 1 | **P0** | 1 | Operate. |
| FR-092 | Services `[BUILT]` | 5 | 1 | **P0** | 1 | Operate. |
| FR-093 | Category admin | 3 | 1 | **P1** | 2 | With 060. |
| FR-094 | Resource admin | 1 | 2 | P2 | 2 | With rooms. |
| FR-095 | Payments admin | 4 | 2 | **P2** | 3 | With 076. |
| FR-096 | Promotions | 2 | 2 | P3 | 3 | With 025. |
| FR-097 | Settings `[BUILT]` | 4 | 1 | **P0** | 1 | Operate. |
| FR-098 | Structured hours | 4 | 3 | **P1** | 2 | Availability. |
| FR-099 | Policy config | 3 | 1 | **P1** | 2 | Transparency. |
| FR-100 | Audit log | 3 | 2 | **P1** | 2 | Accountability. |
| FR-101 | Notifications `[PARTIAL]` | 3 | 2 | **P1** | 2 | Ops. |
| FR-102 | Reports | 4 | 4 | **P2** | 4 | Management. |

## H. Notifications

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-103 | Confirmation `[BUILT]` | 5 | 1 | **P0** | 1 | Reduces no-shows. |
| FR-104 | Cancellation `[BUILT]` | 4 | 1 | **P0** | 1 | Clarity. |
| FR-105 | Admin alert `[BUILT]` | 4 | 1 | **P0** | 1 | Prep. |
| FR-106 | Late-cancel alert `[BUILT]` | 3 | 1 | **P1** | 2 | Policy enforcement. |
| FR-107 | Reschedule notice | 3 | 1 | **P1** | 2 | With 019. |
| FR-108 | Reminders | 4 | 3 | **P1** | 2 | No-show reduction. |
| FR-109 | Payment notices | 3 | 2 | P2 | 3 | With 076. |
| FR-110 | Preferences | 2 | 3 | P2 | 3 | Compliance. |
| FR-111 | SMS | 3 | 4 | P2 | 3 | Kenya-relevant. |
| FR-112 | WhatsApp | 2 | 4 | P3 | 4 | Nice-to-have. |

## I. CRM

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-113 | Customer 360 `[PARTIAL]` | 3 | 2 | **P1** | 2 | Personalisation. |
| FR-114 | Preferences | 3 | 1 | P2 | 3 | Cheap, high perceived value. |
| FR-115 | Staff notes | 2 | 1 | P2 | 2 | With 113. |
| FR-116 | Segmentation | 2 | 3 | P3 | 4 | Scale. |
| FR-117 | Loyalty | 2 | 4 | P3 | 4 | Liability. |
| FR-118 | Memberships | 1 | 4 | P3 | 4 | Niche. |
| FR-119 | Feedback/campaigns | 2 | 3 | P3 | 4 | With reviews. |

## J. Reporting

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-120 | Bookings report | 3 | 2 | P2 | 4 | Basic ops. |
| FR-121 | Revenue report | 4 | 2 | P2 | 4 | Owner's key question. |
| FR-122 | Popular services | 3 | 1 | P2 | 4 | Cheap. |
| FR-123 | Utilisation | 3 | 2 | P2 | 4 | Staffing. |
| FR-124 | Cancel/no-show | 3 | 1 | P2 | 4 | Policy tuning. |
| FR-125 | Retention | 2 | 3 | P3 | 5 | Maturity. |
| FR-126 | Funnel | 1 | 3 | P3 | 5 | Maturity. |
| FR-127 | Scheduled reports | 2 | 2 | P3 | 4 | Convenience. |

## K. Platform

| ID | Feature | Value | Cost | Priority | Phase | Justification |
|----|---------|-------|------|----------|-------|---------------|
| FR-128 | Server authz `[BUILT]` | 5 | 2 | **P0** | 1 | Security. |
| FR-129 | Zod validation `[BUILT]` | 5 | 1 | **P0** | 1 | Security. |
| FR-130 | Rate limiting `[BUILT]` | 4 | 1 | **P1** | 1 | Abuse. |
| FR-131 | CSRF `[BUILT]` | 5 | 1 | **P1** | 1 | Security. |
| FR-132 | Audit infra | 3 | 2 | **P1** | 2 | With 100. |
| FR-133 | Backups | 4 | 2 | **P1** | 1 | Data safety. |
| FR-134 | Health check | 3 | 1 | **P1** | 2 | Ops. |
| FR-135 | Logging/errors `[PARTIAL]` | 3 | 1 | **P1** | 2 | Ops. |
| FR-136 | Privacy/export | 3 | 3 | P2 | 3 | Compliance. |
| FR-137 | Multi-branch | 1 | 5 | P3 | 5 | Premature. |
| FR-138 | Feature flags | 2 | 1 | P2 | 2 | Cheap safety. |

---

## Summary by priority

| Priority | Count | Release |
|----------|-------|---------|
| **P0** | 35 | MVP (Phase 1) |
| **P1** | 37 | Phase 2 (operational management) |
| **P2** | 42 | Phase 3 (payments & engagement) + Phase 4 |
| **P3** | 24 | Phase 4–5 |

## Summary by value/cost quadrant

| | Low cost (≤2) | High cost (≥3) |
|---|---|---|
| **High value (≥4)** | **Do first** — FR-001/003/007/008/009/012/015/016/018/027/028/033/042/048/049/050/059/061/062/065/089/091/092/097/103/104/105/128/129/133 | **Plan carefully** — FR-019, FR-030/031/032/034/035, FR-037, FR-051/052, FR-076, FR-088, FR-102 |
| **Lower value (≤3)** | Fill-ins — FR-013/014/026/041/064/067/099/106/107/130/131/134/135 | **Avoid for now** — FR-022/023/024/040/045/057/069/073/087/112/117/118/125/126/137 |

**Rule of thumb:** the MVP is almost entirely the top-left quadrant (already built). The first *new* build should be the cheap high-value items (FR-041, FR-067, FR-099, FR-107, FR-134), then the high-cost high-value items in Phase 2 (FR-019, FR-037, FR-051/052, FR-088).