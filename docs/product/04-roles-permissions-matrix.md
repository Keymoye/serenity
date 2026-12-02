# 04 — User Roles & Permissions Matrix

> **Scope:** six roles, their responsibilities, permitted and restricted actions, data visibility, and authorisation requirements. Also answers the practical question: *which roles can one person hold in a small spa?*

---

## 1. Role definitions

| ID | Role | Description | Current state |
|----|------|-------------|---------------|
| ROLE-1 | **Guest** | Unauthenticated visitor | `[BUILT]` |
| ROLE-2 | **Customer** | Registered, authenticated booker | `[BUILT]` |
| ROLE-3 | **Therapist / Staff** | Delivers services; may have a restricted login | `[GAP]` (no login today) |
| ROLE-4 | **Receptionist** | Front desk: books, checks in, takes payment | `[GAP]` |
| ROLE-5 | **Manager** | Runs daily operations, staff, promotions, reports | `[GAP]` |
| ROLE-6 | **System administrator** | Configuration, security, data, integrations | `[PARTIAL]` (`admin` only) |

**Today the system has exactly two roles:** `admin` and `customer` (`lib/config/constants.ts`). Everything below beyond ROLE-1/2/6 is a target state requiring FR-052 (RBAC).

---

## 2. Permission matrix

Legend: **Y** allowed · **—** denied · **O** allowed if owner/assigned · **A** allowed with approval/audit.

| Capability | Guest | Customer | Therapist | Receptionist | Manager | Admin |
|---|---|---|---|---|---|---|
| Browse services & therapists | Y | Y | Y | Y | Y | Y |
| Create account / log in | Y | Y | Y | Y | Y | Y |
| Edit own profile | — | Y | O | O | O | O |
| Book an appointment (self) | — | Y | O | Y | Y | Y |
| Book on behalf of a guest (walk-in) | — | — | — | Y | Y | Y |
| View own bookings | — | Y | O | — | — | — |
| Cancel own booking (within deadline) | — | Y | O | Y | Y | Y |
| Reschedule own booking | — | Y | O | Y | Y | Y |
| Cancel any booking (late / override) | — | — | — | A | Y | Y |
| Mark no-show / check-in | — | — | O | Y | Y | Y |
| View today's full schedule | — | — | O | Y | Y | Y |
| View all customers | — | — | — | Y | Y | Y |
| Add internal customer notes | — | — | O | Y | Y | Y |
| View customer contact details | — | O | O | Y | Y | Y |
| Create/edit services | — | — | — | — | A | Y |
| Activate/deactivate services | — | — | — | — | Y | Y |
| Manage categories | — | — | — | — | Y | Y |
| Create/edit therapists | — | — | — | — | Y | Y |
| Assign therapists to services | — | — | — | — | Y | Y |
| Set therapist working hours / leave | — | — | O | — | Y | Y |
| Manage rooms & resources | — | — | — | — | Y | Y |
| View own schedule only | — | — | Y | — | — | — |
| Record cash payment | — | — | — | Y | Y | Y |
| Take M-PESA payment | — | Y | — | Y | Y | Y |
| Issue refund | — | — | — | — | A | Y |
| View revenue reports | — | — | — | — | Y | Y |
| View therapist performance | — | — | O | — | Y | Y |
| Create promotions / discounts | — | — | — | — | Y | Y |
| Edit business settings & hours | — | — | — | — | Y | Y |
| Change cancellation policy | — | — | — | — | — | Y |
| View audit log | — | — | — | — | Y | Y |
| Manage roles & permissions | — | — | — | — | — | Y |
| Manage integrations / API keys | — | — | — | — | — | Y |
| Export / delete customer data | — | O | — | — | — | Y |
| View unread messages inbox | — | — | — | Y | Y | Y |

---

## 3. Data visibility rules

| Data | Rule |
|---|---|
| Customer's own bookings | Visible only to that customer, plus any staff member (role ≥ receptionist). |
| Therapist's schedule | Therapist sees own; reception/manager/admin see all. |
| Customer phone/email | Staff only; never exposed on public endpoints. |
| Internal notes | Staff only; never returned to the customer API. |
| Payments | Customer sees own; staff see all; therapist sees own commissions only. |
| Audit log | Manager/admin only. |
| Business settings | Public subset (name, address, hours, phone) vs. private subset (API keys, policy config). |
| Reports | Manager/admin; therapist sees own performance only. |

**Enforcement:** visibility is enforced in the **service/repository layer**, not by filtering in the UI. Every customer-scoped query includes `customer_id = currentUser` (BR-090).

---

## 4. Authorisation requirements

| Requirement | Detail |
|---|---|
| Server-side only | `requireAdmin()` / `requireCustomer()` on every protected route; middleware is a convenience, not the control. |
| Deny by default | New routes are admin-only until explicitly opened. |
| Ownership checks | Any object access by id verifies ownership or staff role (BR-090). |
| Role source of truth | `profiles.role`; never trust a client-supplied role. |
| Privilege escalation | Only ROLE-6 can change roles (FR-052). |
| Audit | Every admin/manager mutation writes an audit entry (FR-100). |
| Session | Supabase cookies `HttpOnly`/`Secure`/`SameSite=Lax`; refresh in middleware for all protected matchers. |
| Step-up auth | Refunds, role changes and policy changes require recent login *(provisional, P2)*. |

---

## 5. Combining roles in a small spa

A single-branch spa typically has **2–4 humans**. Recommended combinations:

| Real person | Suggested role | Rationale |
|---|---|---|
| Owner / founder | **Admin** (with Manager capabilities) | Needs full configuration and financial visibility. |
| Salon manager (if any) | **Manager** | Daily operations without ability to change security settings. |
| Front desk staff | **Receptionist** | Books, checks in, takes cash; cannot edit services or roles. |
| Therapists | **Therapist** (Phase 2) or no login (Phase 1) | See own schedule; no access to other therapists' data or revenue. |

**Guidance**
- Do **not** collapse Receptionist into Admin: it removes the audit boundary for cash handling.
- In Phase 1 (no staff logins), the owner uses the `admin` account for reception duties. This is acceptable only while there is one operator; it becomes a risk (RSK-006) as soon as staff share the device.
- A therapist must **never** hold Admin: they could alter prices, roles or the audit log.

---

## 6. Role-to-feature trace

| Role | Primary features |
|---|---|
| Guest | FR-001, FR-003, FR-026 |
| Customer | FR-007–FR-019, FR-027–FR-035, FR-103–FR-104, FR-108 |
| Therapist | FR-056, FR-058 (own), FR-041 (own) |
| Receptionist | FR-039, FR-041, FR-086, FR-089 (view), FR-090 (view) |
| Manager | FR-088, FR-095, FR-102, FR-120–FR-127, FR-100 |
| Admin | FR-048–FR-050, FR-059–FR-070, FR-097–FR-101, FR-128–FR-138 |

See `08-prioritization-matrix.md` for when each role's surface area ships.