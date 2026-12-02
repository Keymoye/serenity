# 01 — Product Feature Catalogue

> **Scope:** every identified feature across functional areas A–K. Each entry carries an ID, current-state marker, priority, complexity, primary user, dependencies, governing business rules and its acceptance-criteria reference.
> **Companion docs:** rules in `05`, criteria in `12`, scoring in `08`, sequencing in `09`/`10`.

---

## 0. Current state vs. target (baseline)

| Capability | Today in Serenity | Target state |
|---|---|---|
| Service discovery | Public list + detail page, category as free text | + search, filter, sort, real categories |
| Auth | Email/password, Google OAuth, magic link, reset | + staff accounts, RBAC beyond admin/customer |
| Booking | 4-step wizard, 30 s slot lock, confirm, cancel | + reschedule, buffers, hours, walk-in, no-show |
| Concurrency | Atomic `try_lock_slot` RPC + unique index | unchanged (already correct) |
| Staff | Therapist records + service assignment | + logins, hours, leave, calendar, commission |
| Services | CRUD, images, duration, price, active flag | + add-ons, packages, promo pricing, restrictions |
| Resources | none (implicit single room) | rooms, capacity, allocation, maintenance |
| Payments | none | M-PESA STK, deposits, refunds, invoices |
| Admin | 3 counters, lists, settings, messages | + calendar, customers, audit log, reports |
| Notifications | Email only (4 templates) | + reminders, SMS/WhatsApp, preferences |
| CRM | profile + history | + preferences, notes, segments, loyalty |
| Reporting | 3 counters | operational reports → BI |
| Platform | Zod, CSRF, error mapper, rate limit on auth | + booking rate limit, backups, health, privacy |

**Reading the markers:** `[BUILT]` usable today · `[PARTIAL]` some pieces exist · `[GAP]` absent.

---

## A. Customer-facing features

#### FR-001 · Guest service catalogue `[BUILT]`
`P0` · `S` · Guest · deps: — · rules: BR-001 · AC-001
Public, indexable list of active services showing image, name, category, duration and price.

#### FR-002 · Service categories & grouping `[PARTIAL]`
`P1` · `S` · Guest · deps: FR-060 · rules: BR-002 · AC-002
Services grouped under named categories (Massage, Facials, Body, Packages) instead of one free-text field.

#### FR-003 · Service detail page `[BUILT]`
`P0` · `S` · Guest · deps: FR-001 · rules: BR-001, BR-003 · AC-003
Full description, duration, price, image gallery, therapist list and a "Book now" entry point.

#### FR-004 · Service search `[GAP]`
`P2` · `M` · Guest · deps: FR-001 · rules: BR-004 · AC-004
Keyword search over name, category and description, tolerant of typos and partial words.

#### FR-005 · Service filtering `[GAP]`
`P2` · `M` · Guest · deps: FR-002, FR-061 · rules: BR-004 · AC-005
Filter by category, price band and duration; filters combine and are reflected in the URL.

#### FR-006 · Service sorting `[GAP]`
`P3` · `S` · Guest · deps: FR-001 · rules: — · AC-006
Sort by price (asc/desc), duration, name and "recommended".

#### FR-007 · Customer registration `[BUILT]`
`P0` · `M` · Guest · deps: — · rules: BR-005, BR-006 · AC-007
Email + password sign-up with name and optional phone; creates profile row; rate limited.

#### FR-008 · Customer login / logout `[BUILT]`
`P0` · `S` · Customer · deps: FR-007 · rules: BR-005 · AC-008
Session cookie auth, protected-route redirect with safe `next` parameter, logout invalidates session.

#### FR-009 · Password reset `[BUILT]`
`P0` · `M` · Guest · deps: FR-008 · rules: BR-005 · AC-009
Email-based reset link, single use, expiry enforced, rate limited, no account enumeration.

#### FR-010 · Google OAuth sign-in `[BUILT]`
`P1` · `M` · Guest · deps: FR-008 · rules: BR-007 · AC-010
PKCE OAuth flow; profile auto-created on first login; hostname must match `NEXT_PUBLIC_APP_URL`.

#### FR-011 · Magic-link sign-in `[BUILT]`
`P2` · `M` · Guest · deps: FR-008 · rules: BR-007 · AC-011
Passwordless email link; depends on Supabase/Resend email deliverability.

#### FR-012 · Customer profile management `[BUILT]`
`P0` · `S` · Customer · deps: FR-008 · rules: BR-008 · AC-012
View/edit name, phone, avatar; avatar upload restricted to 2 MB JPEG/PNG/WebP.

#### FR-013 · Change password `[BUILT]`
`P1` · `S` · Customer · deps: FR-008 · rules: BR-005 · AC-013
Current password verified server-side; new password must satisfy the shared policy.

#### FR-014 · Profile setup / completeness `[BUILT]`
`P1` · `S` · Customer · deps: FR-012 · rules: BR-008 · AC-014
Users without a profile row are routed to `/auth/setup` rather than treated as unauthenticated.

#### FR-015 · Upcoming appointments `[BUILT]`
`P0` · `S` · Customer · deps: FR-032 · rules: BR-009 · AC-015
Dashboard list of the customer's future confirmed bookings, soonest first.

#### FR-016 · Booking history `[BUILT]`
`P0` · `S` · Customer · deps: FR-032 · rules: BR-009, BR-010 · AC-016
Past and cancelled bookings with status, date, service, therapist and reference code.

#### FR-017 · Booking detail & receipt `[PARTIAL]`
`P1` · `M` · Customer · deps: FR-016 · rules: BR-010 · AC-017
Single-booking view with all snapshot data (service name/price at booking time), status and actions.

#### FR-018 · Online cancellation `[BUILT]`
`P0` · `M` · Customer · deps: FR-032 · rules: BR-011, BR-012 · AC-018
Customer cancels ahead of the deadline; slot reopens; confirmation email sent; late attempts blocked.

#### FR-019 · Online rescheduling `[GAP]`
`P1` · `L` · Customer · deps: FR-018, FR-030, FR-031 · rules: BR-013 · AC-019
Move a booking to a new slot: availability recalculated, old slot released, new slot locked atomically.

#### FR-020 · Public therapist profiles `[PARTIAL]`
`P2` · `M` · Guest · deps: FR-048 · rules: — · AC-020
Therapist bio, specialties, photo and offered services; currently the detail route was removed as unlinked.

#### FR-021 · Favourite services `[GAP]`
`P3` · `M` · Customer · deps: FR-008 · rules: — · AC-021
Save services for later; shown on the customer dashboard.

#### FR-022 · Reviews & ratings `[GAP]`
`P2` · `L` · Customer · deps: FR-032, FR-042 · rules: BR-014 · AC-022
Post-visit star rating and comment, one per completed booking, moderated by staff.

#### FR-023 · Gift cards `[GAP]`
`P3` · `L` · Guest · deps: FR-076 · rules: BR-015 · AC-023
Sell a prepaid voucher code redeemable against future bookings.

#### FR-024 · Packages / prepaid bundles `[GAP]`
`P3` · `L` · Guest · deps: FR-069, FR-076 · rules: BR-015 · AC-024
Sell a bundle of N sessions at a discount, redeemable one session at a time.

#### FR-025 · Promo codes & discounts `[GAP]`
`P2` · `M` · Guest · deps: FR-062 · rules: BR-016 · AC-025
Time-boxed percentage or fixed-amount discount codes with usage caps.

#### FR-026 · Contact & support form `[BUILT]`
`P1` · `S` · Guest · deps: — · rules: BR-017 · AC-026
Validated contact form storing a message for admin review; no account required.

---

## B. Booking & appointment management

#### FR-027 · Service selection step `[BUILT]`
`P0` · `S` · Customer · deps: FR-001 · rules: BR-001 · AC-027
Wizard step 1: pick one active service; shows duration and price.

#### FR-028 · Therapist selection step `[BUILT]`
`P0` · `S` · Customer · deps: FR-049 · rules: BR-018 · AC-028
Wizard step 2: only active therapists assigned to the chosen service.

#### FR-029 · Date & time selection `[BUILT]`
`P0` · `M` · Customer · deps: FR-030 · rules: BR-003, BR-019 · AC-029
Calendar with selectable dates and a slot list; past and unavailable slots disabled.

#### FR-030 · Availability calculation `[BUILT]`
`P0` · `M` · Customer · deps: FR-037, FR-054 · rules: BR-003, BR-019, BR-020 · AC-030
Returns bookable slots for a therapist/date, excluding booked, locked, past and out-of-hours slots.

#### FR-031 · Slot hold with expiry `[BUILT]`
`P0` · `M` · Customer · deps: FR-030 · rules: BR-021, BR-022 · AC-031
30-second atomic hold via `try_lock_slot`; ownership tracked; expiry releases the slot automatically.

#### FR-032 · Booking confirmation `[BUILT]`
`P0` · `M` · Customer · deps: FR-031 · rules: BR-023, BR-024 · AC-032
Atomically marks the slot booked and inserts the booking; emails confirmation; redirects to dashboard.

#### FR-033 · Booking reference code `[BUILT]`
`P0` · `S` · Customer · deps: FR-032 · rules: BR-025 · AC-033
Human-readable unique reference (`SS-YYMMDD-XXXXX`) shown to customer and staff.

#### FR-034 · Double-booking prevention `[BUILT]`
`P0` · `M` · System · deps: FR-031 · rules: BR-026 · AC-034
Three layers: atomic slot lock, conditional `UPDATE … WHERE is_available`, unique index on `time_slot_id`.

#### FR-035 · Concurrent booking handling `[BUILT]`
`P0` · `M` · System · deps: FR-034 · rules: BR-027 · AC-035
Second concurrent confirm receives 409 and a retry message; no partial writes remain.

#### FR-036 · Preparation & cleanup buffers `[GAP]`
`P1` · `M` · Admin · deps: FR-067 · rules: BR-028 · AC-036
Per-service setup/cleanup minutes extend the occupied interval used for availability.

#### FR-037 · Working hours, breaks & time off `[PARTIAL]`
`P1` · `L` · Admin · deps: FR-054 · rules: BR-029, BR-030 · AC-037
Weekly opening pattern, therapist breaks and leave that remove slots from availability.

#### FR-038 · Room / resource allocation `[GAP]`
`P2` · `L` · System · deps: FR-071, FR-073 · rules: BR-031 · AC-038
Each appointment reserves a room; allocation is validated for conflicts.

#### FR-039 · Walk-in booking (reception) `[GAP]`
`P1` · `M` · Receptionist · deps: FR-089, FR-052 · rules: BR-032 · AC-039
Staff create a booking on behalf of a guest standing at the desk, including phone-only customers.

#### FR-040 · Recurring appointments `[GAP]`
`P3` · `L` · Customer · deps: FR-032 · rules: BR-033 · AC-040
Repeat a booking weekly/fortnightly for N occurrences, each occurrence independently confirmable.

#### FR-041 · No-show recording `[GAP]`
`P1` · `S` · Receptionist · deps: FR-042 · rules: BR-034 · AC-041
Mark a booking as no-show; slot stays consumed; customer history reflects it.

#### FR-042 · Appointment status lifecycle `[PARTIAL]`
`P0` · `M` · System · deps: FR-032 · rules: BR-035 · AC-042
Explicit states (pending → confirmed → completed / cancelled / no-show) with validated transitions only.

#### FR-043 · Admin booking modification `[PARTIAL]`
`P1` · `M` · Admin · deps: FR-089 · rules: BR-036 · AC-043
Change therapist, date/time or notes on an existing booking with full recalculation and audit entry.

#### FR-044 · Time zone & DST correctness `[PARTIAL]`
`P1` · `M` · System · deps: — · rules: BR-037 · AC-044
Store UTC, render `Africa/Nairobi` (UTC+3, no DST); reject ambiguous local times on DST edges elsewhere.

#### FR-045 · Waitlist `[GAP]`
`P3` · `L` · Customer · deps: FR-030 · rules: BR-038 · AC-045
Join a waitlist for a full slot; auto-notify when it frees up.

#### FR-046 · Internal booking notes `[PARTIAL]`
`P2` · `S` · Staff · deps: FR-089 · rules: BR-039 · AC-046
Staff-only notes on a booking, distinct from the customer's own notes.

#### FR-047 · Multi-service / add-on appointments `[GAP]`
`P2` · `L` · Customer · deps: FR-068 · rules: BR-040 · AC-047
Book two or more services in one visit with combined duration and price.

---

## C. Staff & therapist management

#### FR-048 · Therapist CRUD `[BUILT]`
`P0` · `M` · Admin · deps: — · rules: BR-041 · AC-048
Create, edit, activate/deactivate therapists with photo, title, bio.

#### FR-049 · Therapist–service assignment `[BUILT]`
`P0` · `M` · Admin · deps: FR-048, FR-059 · rules: BR-042 · AC-049
Many-to-many assignment; drives which therapists appear in booking step 2.

#### FR-050 · Therapist activate / deactivate `[BUILT]`
`P0` · `S` · Admin · deps: FR-048 · rules: BR-043 · AC-050
Deactivation hides the therapist from new bookings without deleting history.

#### FR-051 · Staff accounts & authentication `[GAP]`
`P1` · `L` · Staff · deps: FR-052 · rules: BR-044 · AC-051
Therapist/receptionist logins with restricted scope; no admin capabilities.

#### FR-052 · Roles & permissions (RBAC) `[PARTIAL]`
`P1` · `L` · Admin · deps: — · rules: BR-045 · AC-052
Six roles with a permission matrix enforced server-side, not just by hiding UI.

#### FR-053 · Specialties & qualifications `[PARTIAL]`
`P2` · `S` · Admin · deps: FR-048 · rules: — · AC-053
Structured qualification/certification list per therapist, shown on public profile.

#### FR-054 · Therapist working hours `[GAP]`
`P1` · `M` · Admin · deps: FR-037 · rules: BR-029 · AC-054
Per-weekday start/end and break windows per therapist.

#### FR-055 · Therapist leave management `[GAP]`
`P2` · `M` · Admin · deps: FR-054 · rules: BR-030 · AC-055
Date-range leave that suppresses availability and notifies affected customers.

#### FR-056 · Staff calendar & schedule view `[PARTIAL]`
`P1` · `M` · Staff · deps: FR-088 · rules: BR-046 · AC-056
A therapist's own day/week agenda; reception sees all therapists.

#### FR-057 · Commission tracking `[GAP]`
`P3` · `L` · Admin · deps: FR-121 · rules: BR-047 · AC-057
Per-therapist commission rate applied to completed booking value.

#### FR-058 · Staff performance reporting `[GAP]`
`P2` · `M` · Manager · deps: FR-123 · rules: — · AC-058
Bookings, revenue, utilisation and rating per therapist over a period.

---

## D. Service management

#### FR-059 · Service CRUD `[BUILT]`
`P0` · `M` · Admin · deps: — · rules: BR-048 · AC-059
Create/edit services with name, category, duration, price, description, active flag.

#### FR-060 · Service categories management `[PARTIAL]`
`P1` · `M` · Admin · deps: FR-059 · rules: BR-002 · AC-060
Manage the category vocabulary (add/rename/reorder) instead of free text.

#### FR-061 · Service duration `[BUILT]`
`P0` · `S` · Admin · deps: FR-059 · rules: BR-049 · AC-061
Duration in minutes (15–600) used for slot length and availability.

#### FR-062 · Service pricing `[BUILT]`
`P0` · `S` · Admin · deps: FR-059 · rules: BR-050 · AC-062
Non-negative KES price; displayed with `en-KE` formatting.

#### FR-063 · Promotional pricing `[GAP]`
`P2` · `M` · Admin · deps: FR-062 · rules: BR-051 · AC-063
Time-boxed special price per service, auto-reverting to the base price.

#### FR-064 · Service image gallery `[BUILT]`
`P1` · `M` · Admin · deps: FR-059 · rules: BR-052 · AC-064
Up to 8 images per service, ordered, with upload validation.

#### FR-065 · Service active / inactive `[BUILT]`
`P0` · `S` · Admin · deps: FR-059 · rules: BR-053 · AC-065
Inactive services are hidden from booking but keep historical references intact.

#### FR-066 · Required resources (room/equipment) `[GAP]`
`P3` · `M` · Admin · deps: FR-071 · rules: BR-054 · AC-066
Declare which room type and equipment a service needs.

#### FR-067 · Prep & cleanup time per service `[GAP]`
`P1` · `S` · Admin · deps: FR-059 · rules: BR-028 · AC-067
Setup/cleanup minutes stored per service, default 0.

#### FR-068 · Add-on service definitions `[GAP]`
`P2` · `M` · Admin · deps: FR-059 · rules: BR-055 · AC-068
Mark services as add-ons with a parent service and surcharge.

#### FR-069 · Service packages `[GAP]`
`P3` · `L` · Admin · deps: FR-059 · rules: BR-015 · AC-069
Define a bundle of sessions with a package price and validity window.

#### FR-070 · Service availability restrictions `[GAP]`
`P2` · `M` · Admin · deps: FR-037 · rules: BR-056 · AC-070
Restrict a service to certain weekdays or therapists.

---

## E. Resource & facility management

#### FR-071 · Treatment room registry `[GAP]`
`P2` · `M` · Admin · deps: — · rules: BR-057 · AC-071
CRUD for rooms with name, type, capacity and active flag.

#### FR-072 · Resource capacity & type `[GAP]`
`P2` · `M` · Admin · deps: FR-071 · rules: BR-058 · AC-072
Beds, chairs and equipment tracked as typed resources with capacity.

#### FR-073 · Resource availability & allocation `[GAP]`
`P2` · `L` · System · deps: FR-071, FR-038 · rules: BR-031 · AC-073
Allocation engine that assigns a free compatible resource to each appointment.

#### FR-074 · Resource conflict prevention `[GAP]`
`P2` · `M` · System · deps: FR-073 · rules: BR-059 · AC-074
Reject allocation when the resource is already reserved for an overlapping interval.

#### FR-075 · Resource maintenance windows `[GAP]`
`P3` · `M` · Admin · deps: FR-071 · rules: BR-060 · AC-075
Block a resource for maintenance so it is not allocated.

---

## F. Payment & financial management

#### FR-076 · M-PESA STK push payment `[GAP]`
`P2` · `L` · Customer · deps: FR-032 · rules: BR-061 · AC-076
Initiate an STK push to the customer's phone, poll for completion, record the receipt.

#### FR-077 · Payment status tracking `[GAP]`
`P2` · `M` · System · deps: FR-076 · rules: BR-062 · AC-077
Explicit payment states (unpaid → pending → paid / failed) separate from booking status.

#### FR-078 · Deposits & partial payments `[GAP]`
`P2` · `L` · Customer · deps: FR-076, FR-083 · rules: BR-063 · AC-078
Pay a configurable deposit at booking and the balance later; both recorded against one booking.

#### FR-079 · Full payment at booking `[GAP]`
`P2` · `M` · Customer · deps: FR-076 · rules: BR-064 · AC-079
Pay the whole amount during confirmation; booking is confirmed only after payment success.

#### FR-080 · Refunds `[GAP]`
`P3` · `L` · Admin · deps: FR-076 · rules: BR-065 · AC-080
Record a full or partial refund with reason; original payment remains in history.

#### FR-081 · Payment history `[GAP]`
`P2` · `M` · Customer · deps: FR-077 · rules: BR-066 · AC-081
Customer sees their payments and receipts per booking.

#### FR-082 · Invoices & receipts `[GAP]`
`P2` · `M` · Admin · deps: FR-077 · rules: BR-067 · AC-082
Generate a printable/PDF receipt with reference, service, amount and date.

#### FR-083 · Outstanding balances `[GAP]`
`P3` · `M` · Admin · deps: FR-078 · rules: BR-068 · AC-083
Report of bookings with an unpaid balance, filterable by date.

#### FR-084 · Discount code application `[GAP]`
`P2` · `M` · Customer · deps: FR-025 · rules: BR-016 · AC-084
Apply a valid code at confirm; price recalculated and snapshot stored.

#### FR-085 · Gift card redemption `[GAP]`
`P3` · `L` · Customer · deps: FR-023 · rules: BR-015 · AC-085
Redeem a gift card code against a booking, decrementing the balance.

#### FR-086 · Cash / manual payment recording `[GAP]`
`P2` · `S` · Receptionist · deps: FR-077 · rules: BR-069 · AC-086
Record a cash payment taken at the desk against a booking.

#### FR-087 · Payment reconciliation `[GAP]`
`P3` · `L` · Admin · deps: FR-077 · rules: BR-070 · AC-087
Daily comparison of recorded payments against M-PESA statement totals.

---

## G. Administrative dashboard

#### FR-088 · Booking calendar `[GAP]`
`P1` · `L` · Admin · deps: FR-089 · rules: BR-071 · AC-088
Day/week calendar of all appointments, filterable by therapist and status.

#### FR-089 · Appointment management (admin) `[BUILT]`
`P0` · `M` · Admin · deps: FR-032 · rules: BR-072 · AC-089
List, filter and update bookings; change status; view customer and service detail.

#### FR-090 · Customer management `[GAP]`
`P1` · `M` · Admin · deps: FR-012 · rules: BR-073 · AC-090
Search customers, view history and notes, deactivate a customer account.

#### FR-091 · Therapist management (admin) `[BUILT]`
`P0` · `M` · Admin · deps: FR-048 · rules: BR-041 · AC-091
Admin screens for therapist records, assignment and activation.

#### FR-092 · Service management (admin) `[BUILT]`
`P0` · `M` · Admin · deps: FR-059 · rules: BR-048 · AC-092
Admin screens for service records, images and ordering.

#### FR-093 · Category management (admin) `[GAP]`
`P1` · `S` · Admin · deps: FR-060 · rules: BR-002 · AC-093
Admin CRUD for the category list.

#### FR-094 · Resource management (admin) `[GAP]`
`P2` · `M` · Admin · deps: FR-071 · rules: BR-057 · AC-094
Admin screens for rooms/equipment and maintenance windows.

#### FR-095 · Payment management (admin) `[GAP]`
`P2` · `M` · Admin · deps: FR-077 · rules: BR-074 · AC-095
View and record payments, issue refunds, export the day's takings.

#### FR-096 · Promotions management `[GAP]`
`P3` · `M` · Admin · deps: FR-025, FR-063 · rules: BR-051 · AC-096
Create and schedule discount codes and promotional prices.

#### FR-097 · Business settings `[BUILT]`
`P0` · `S` · Admin · deps: — · rules: BR-075 · AC-097
Edit spa name, contact details, address, social links, map embed and opening-hours text.

#### FR-098 · Operating hours configuration `[GAP]`
`P1` · `M` · Admin · deps: FR-037 · rules: BR-029 · AC-098
Structured weekly hours (per weekday) driving availability, replacing free-text strings.

#### FR-099 · Cancellation policy configuration `[GAP]`
`P1` · `S` · Admin · deps: — · rules: BR-011 · AC-099
Admin-set cancellation deadline (hours) and policy text shown at booking.

#### FR-100 · Audit log `[GAP]`
`P1` · `M` · Admin · deps: FR-052 · rules: BR-076 · AC-100
Append-only record of who changed what and when, for bookings, services, staff and settings.

#### FR-101 · Admin notifications `[PARTIAL]`
`P1` · `M` · Admin · deps: FR-110 · rules: BR-077 · AC-101
In-app alert centre for new bookings, cancellations and late cancellations.

#### FR-102 · Reporting & analytics `[GAP]`
`P2` · `L` · Manager · deps: FR-121 · rules: — · AC-102
Operational reports (bookings, revenue, utilisation) with date-range filters and export.

---

## H. Notifications & communication

#### FR-103 · Booking confirmation email `[BUILT]`
`P0` · `S` · Customer · deps: FR-032 · rules: BR-078 · AC-103
Sends service, therapist, date/time, reference and location after confirmation.

#### FR-104 · Cancellation email `[BUILT]`
`P0` · `S` · Customer · deps: FR-018 · rules: BR-078 · AC-104
Confirms cancellation and states whether the slot was released.

#### FR-105 · Admin new-booking alert `[BUILT]`
`P0` · `S` · Admin · deps: FR-032 · rules: BR-078 · AC-105
Notifies staff of each new booking with customer and slot detail.

#### FR-106 · Late-cancellation alert `[BUILT]`
`P1` · `S` · Admin · deps: FR-018 · rules: BR-079 · AC-106
Alerts the manager when a cancellation breaches the deadline.

#### FR-107 · Rescheduling notification `[GAP]`
`P1` · `S` · Customer · deps: FR-019 · rules: BR-078 · AC-107
Sends old and new slot details after a successful reschedule.

#### FR-108 · Appointment reminders `[GAP]`
`P1` · `M` · Customer · deps: FR-032 · rules: BR-080 · AC-108
Scheduled reminder (default 24 h before) via email, with SMS as a later channel.

#### FR-109 · Payment notifications `[GAP]`
`P2` · `M` · Customer · deps: FR-076 · rules: BR-081 · AC-109
Confirms successful payment and alerts on failure.

#### FR-110 · Notification preference centre `[GAP]`
`P2` · `M` · Customer · deps: FR-052 · rules: BR-082 · AC-110
Per-channel opt-in for reminders and marketing; transactional messages always sent.

#### FR-111 · SMS notifications `[GAP]`
`P2` · `L` · Customer · deps: FR-108 · rules: BR-083 · AC-111
SMS reminders and confirmations via an African SMS gateway.

#### FR-112 · WhatsApp notifications `[GAP]`
`P3` · `L` · Customer · deps: FR-111 · rules: BR-083 · AC-112
WhatsApp template messages for confirmations and reminders.

---

## I. Customer relationship management

#### FR-113 · Customer profile & history `[PARTIAL]`
`P1` · `M` · Admin · deps: FR-012 · rules: BR-084 · AC-113
360° view: contact details, visit count, spend, preferences, notes.

#### FR-114 · Customer preferences `[GAP]`
`P2` · `S` · Customer · deps: FR-012 · rules: BR-085 · AC-114
Preferred therapist, pressure, allergies and areas of focus, attached to the profile.

#### FR-115 · Customer notes (staff) `[GAP]`
`P2` · `S` · Staff · deps: FR-113 · rules: BR-086 · AC-115
Internal notes visible only to staff, with author and timestamp.

#### FR-116 · Customer segmentation `[GAP]`
`P3` · `M` · Manager · deps: FR-113 · rules: BR-087 · AC-116
Group customers by frequency, spend or favourite service for campaigns.

#### FR-117 · Loyalty points `[GAP]`
`P3` · `L` · Customer · deps: FR-032 · rules: BR-088 · AC-117
Earn points per completed visit, redeemable against future bookings.

#### FR-118 · Memberships `[GAP]`
`P3` · `L` · Customer · deps: FR-117 · rules: BR-088 · AC-118
Monthly membership with a fixed allowance of sessions.

#### FR-119 · Feedback & retention campaigns `[GAP]`
`P3` · `M` · Manager · deps: FR-022 · rules: BR-089 · AC-119
Post-visit feedback request and win-back messages for lapsed customers.

---

## J. Reporting & analytics

#### FR-120 · Bookings report `[GAP]`
`P2` · `M` · Manager · deps: FR-089 · rules: — · AC-120
Bookings by day/week/month, by status, by service and by therapist.

#### FR-121 · Revenue report `[GAP]`
`P2` · `M` · Manager · deps: FR-077 · rules: — · AC-121
Recognised revenue per period; cash vs. M-PESA split; excludes unpaid.

#### FR-122 · Popular services `[GAP]`
`P2` · `S` · Manager · deps: FR-120 · rules: — · AC-122
Rank services by booking count and revenue.

#### FR-123 · Utilisation & performance `[GAP]`
`P2` · `M` · Manager · deps: FR-054, FR-058 · rules: — · AC-123
Therapist utilisation (booked minutes ÷ available minutes) and room utilisation.

#### FR-124 · Cancellation & no-show rates `[GAP]`
`P2` · `S` · Manager · deps: FR-041 · rules: — · AC-124
Rate per period and per therapist, with reasons where captured.

#### FR-125 · Customer retention `[GAP]`
`P3` · `M` · Manager · deps: FR-113 · rules: — · AC-125
Share of customers returning within N days; new vs. returning split.

#### FR-126 · Booking conversion funnel `[GAP]`
`P3` · `M` · Manager · deps: FR-029 · rules: — · AC-126
Drop-off between service view → therapist → slot → confirm.

#### FR-127 · Scheduled report delivery `[GAP]`
`P3` · `M` · Manager · deps: FR-102 · rules: — · AC-127
Email a weekly/monthly summary to the owner automatically.

---

## K. Platform, security & operations

#### FR-128 · Server-side authorization enforcement `[BUILT]`
`P0` · `M` · System · deps: FR-052 · rules: BR-090 · AC-128
Every protected route calls `requireAdmin()` / `requireCustomer()`; UI hiding is never the control.

#### FR-129 · Input validation (Zod) `[BUILT]`
`P0` · `S` · System · deps: — · rules: BR-091 · AC-129
All POST/PUT bodies validated before touching the service layer; 400 on failure.

#### FR-130 · Rate limiting `[BUILT]`
`P1` · `S` · System · deps: — · rules: BR-092 · AC-130
Auth and booking endpoints rate limited per IP; degrades open if Redis is unavailable.

#### FR-131 · CSRF protection `[BUILT]`
`P1` · `S` · System · deps: — · rules: BR-093 · AC-131
State-changing requests validated against a CSRF token/origin check.

#### FR-132 · Audit logging infrastructure `[GAP]`
`P1` · `M` · System · deps: FR-100 · rules: BR-076 · AC-132
Reusable append-only audit writer used by every mutating admin action.

#### FR-133 · Backup & restore `[GAP]`
`P1` · `M` · Admin · deps: — · rules: BR-094 · AC-133
Automated daily Postgres backups with a tested restore procedure and stated RPO/RTO.

#### FR-134 · Health & readiness endpoint `[GAP]`
`P1` · `S` · System · deps: — · rules: — · AC-134
`GET /api/health` returning DB and dependency status for uptime monitoring.

#### FR-135 · Structured logging & error tracking `[PARTIAL]`
`P1` · `S` · System · deps: — · rules: — · AC-135
Structured logs with correlation IDs; unhandled exceptions surfaced to an error tracker.

#### FR-136 · Data privacy & export `[GAP]`
`P2` · `M` · Customer · deps: FR-113 · rules: BR-095 · AC-136
Customer can request a copy or deletion of their data; deletion respects booking history retention.

#### FR-137 · Multi-branch support `[GAP]`
`P3` · `L` · Admin · deps: FR-071, FR-098 · rules: BR-096 · AC-137
Branch entity scoping services, staff, rooms and bookings.

#### FR-138 · Feature flags `[GAP]`
`P2` · `S` · System · deps: — · rules: — · AC-138
Runtime flags to enable payments/rooms per environment without redeploy.

---

## Priority summary

| Priority | Count | Theme |
|----------|-------|-------|
| P0 | 35 | Core booking lifecycle, auth, service/staff admin, transactional email |
| P1 | 37 | Reschedule, buffers, hours, walk-in, calendar, RBAC, reminders, audit |
| P2 | 42 | Search/filter, rooms, payments, promotions, CRM, operational reporting |
| P3 | 24 | Sorting, loyalty, memberships, recurring, waitlist, multi-branch, BI |
| **Total** | **138** | |

> Detailed per-feature scoring (value vs. cost, release phase) is in `08-prioritization-matrix.md`.