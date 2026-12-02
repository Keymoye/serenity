# 10 — Feature Dependency Map

> **Purpose:** show what must exist before a feature can ship, identify the **critical path**, and name the **enabler** features that unblock many others.
> **Reading:** `A → B` means *A must ship before B*.

---

## 1. Graph (Mermaid)

```mermaid
graph TD
  %% Foundation
  FR001[FR-001 Catalogue] --> FR003[FR-003 Detail]
  FR007[FR-007 Register] --> FR008[FR-008 Login]
  FR008 --> FR012[FR-012 Profile]
  FR012 --> FR014[FR-014 Setup]

  %% Booking core
  FR001 --> FR027[FR-027 Service step]
  FR049[FR-049 Therapist assignment] --> FR028[FR-028 Therapist step]
  FR027 --> FR029[FR-029 Date/Time]
  FR028 --> FR029
  FR054[FR-054 Working hours] --> FR030[FR-030 Availability]
  FR037[FR-037 Hours/breaks] --> FR030
  FR030 --> FR031[FR-031 Hold]
  FR031 --> FR032[FR-032 Confirm]
  FR032 --> FR033[FR-033 Reference]
  FR031 --> FR034[FR-034 Double-booking]
  FR032 --> FR042[FR-042 Status lifecycle]
  FR032 --> FR018[FR-018 Cancel]

  %% Phase 2
  FR067[FR-067 Buffers] --> FR036[FR-036 Buffer logic]
  FR036 --> FR030
  FR037 --> FR098[FR-098 Structured hours]
  FR019[FR-019 Reschedule] --> FR030
  FR019 --> FR031
  FR018 --> FR019
  FR052[FR-052 RBAC] --> FR051[FR-051 Staff logins]
  FR051 --> FR056[FR-056 Staff calendar]
  FR089[FR-089 Admin bookings] --> FR088[FR-088 Calendar]
  FR060[FR-060 Category mgmt] --> FR002[FR-002 Categories]
  FR002 --> FR005[FR-005 Filtering]
  FR032 --> FR108[FR-108 Reminders]
  FR052 --> FR100[FR-100 Audit log]
  FR100 --> FR132[FR-132 Audit infra]

  %% Phase 3
  FR077[FR-077 Payment status] --> FR076[FR-076 M-PESA]
  FR138[FR-138 Feature flags] --> FR076
  FR076 --> FR079[FR-079 Full payment]
  FR076 --> FR109[FR-109 Payment notices]
  FR077 --> FR086[FR-086 Cash recording]
  FR077 --> FR095[FR-095 Payments admin]
  FR077 --> FR081[FR-081 Payment history]
  FR077 --> FR082[FR-082 Invoices]
  FR076 --> FR078[FR-078 Deposits]
  FR078 --> FR083[FR-083 Balances]
  FR062[FR-062 Price] --> FR025[FR-025 Promo codes]
  FR025 --> FR084[FR-084 Discount at checkout]
  FR042 --> FR022[FR-022 Reviews]

  %% Phase 4
  FR089 --> FR102[FR-102 Reports]
  FR077 --> FR121[FR-121 Revenue report]
  FR102 --> FR120[FR-120 Bookings report]
  FR120 --> FR122[FR-122 Popular services]
  FR054 --> FR123[FR-123 Utilisation]
  FR041[FR-041 No-show] --> FR124[FR-124 Cancel rates]
  FR071[FR-071 Rooms] --> FR073[FR-073 Allocation]
  FR073 --> FR074[FR-074 Conflicts]
  FR071 --> FR038[FR-038 Room allocation]
  FR059[FR-059 Service CRUD] --> FR068[FR-068 Add-ons]
  FR068 --> FR047[FR-047 Multi-service]

  %% Phase 5
  FR071 --> FR137[FR-137 Multi-branch]
  FR098 --> FR137
  FR032 --> FR117[FR-117 Loyalty]
  FR117 --> FR118[FR-118 Memberships]
  FR076 --> FR023[FR-023 Gift cards]
  FR023 --> FR085[FR-085 Redemption]
```

---

## 2. Enablers (unblock the most)

| Enabler | Unblocks | Why it's first |
|---|---|---|
| **FR-052 RBAC** | FR-051, FR-056, FR-100, FR-132, FR-095, FR-076 | Every privileged action depends on a role boundary. |
| **FR-030 Availability** | FR-031, FR-032, FR-019, FR-108, FR-038 | The single source of "when can this happen?". |
| **FR-032 Confirm** | FR-033, FR-042, FR-018, FR-022, FR-108, FR-117 | Creates the record everything else references. |
| **FR-077 Payment status** | FR-076, FR-079, FR-081, FR-082, FR-086, FR-095, FR-121 | Payments cannot be modelled without a state column. |
| **FR-037 Hours/breaks** | FR-030, FR-054, FR-098, FR-123 | Availability is wrong without it. |
| **FR-138 Feature flags** | FR-076, FR-071, FR-137 | Lets risky features ship dark. |
| **FR-100 Audit log** | FR-132, and implicitly all admin mutations | Accountability prerequisite for payments. |

---

## 3. Critical path (longest chain)

```
FR-007 → FR-008 → FR-012 → FR-027 → FR-028 → FR-029 → FR-030 → FR-031 → FR-032 → FR-042 → FR-018 → FR-019
```

Second critical path (payments):

```
FR-052 → FR-100 → FR-138 → FR-077 → FR-076 → FR-079 → FR-121
```

Third (scale):

```
FR-037 → FR-098 → FR-071 → FR-073 → FR-137
```

**Implication:** anything that delays FR-030/FR-031/FR-032 delays the entire product. Protect that work.

---

## 4. Dependency table (feature → prerequisites)

| Feature | Hard prerequisites | Can ship without |
|---|---|---|
| FR-002 categories | FR-060 | Search |
| FR-005 filtering | FR-002, FR-061 | — |
| FR-019 reschedule | FR-018, FR-030, FR-031 | Payments |
| FR-022 reviews | FR-032, FR-042 | — |
| FR-036 buffers | FR-067 | Rooms |
| FR-037 hours/breaks | FR-054 | — |
| FR-038 room allocation | FR-071, FR-073 | Payments |
| FR-039 walk-in | FR-089, FR-052 | — |
| FR-047 multi-service | FR-068 | — |
| FR-051 staff logins | FR-052 | — |
| FR-056 staff calendar | FR-051, FR-088 | — |
| FR-076 M-PESA | FR-077, FR-138, FR-032 | Rooms |
| FR-078 deposits | FR-076, FR-083 | — |
| FR-088 calendar | FR-089 | — |
| FR-095 payments admin | FR-077, FR-052 | — |
| FR-100 audit | FR-052 | — |
| FR-102 reports | FR-089 | Payments |
| FR-108 reminders | FR-032 | SMS |
| FR-121 revenue | FR-077 | — |
| FR-123 utilisation | FR-054, FR-058 | — |
| FR-137 multi-branch | FR-071, FR-098 | Loyalty |

---

## 5. What must be true before…

| Before… | …these must exist |
|---|---|
| **Payments (Phase 3)** | FR-052 RBAC, FR-100 audit, FR-077 payment state, FR-138 flags, tested BR-061/062/064, refund policy (OD-12) |
| **Rooms (Phase 4)** | FR-037 hours, FR-071 registry, exclusion constraint (BR-059), allocation transaction |
| **Staff self-service (Phase 2)** | FR-052 RBAC, FR-051 logins, FR-056 calendar, BR-046 own-data rule |
| **Multi-branch (Phase 5)** | FR-137 branch entity, RLS policies (BR-096), FR-098 structured hours, reporting refactor |
| **Loyalty (Phase 5)** | FR-032 confirm, FR-117 ledger, BR-088 non-negative balance |

---

## 6. Parallelisation guidance

- **Track A (booking core):** FR-030/031/032 hardening — single owner, do not parallelise.
- **Track B (admin UX):** FR-088, FR-090, FR-093 — independent of Track A.
- **Track C (platform):** FR-100, FR-132, FR-134, FR-135, FR-138 — independent, low risk.
- **Track D (payments):** starts only after Track A + Track C merge.

Two tracks maximum for a small team; three if one engineer is dedicated to platform.