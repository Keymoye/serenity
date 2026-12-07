# Serenity Spa Booking — Comprehensive Frontend Engineering Audit

**Date:** 2026-11-20
**Scope:** All public, auth, customer, and admin routes + shared UI components
**Method:** Full source inspection (66+ files), compiled-CSS verification, live render check
**Constraint honored:** No application source code was modified. This is analysis only.

> **Evidence integrity note (per audit constraint #10/#11):**
> - Every route below was **source-inspected** and the homepage was **live-rendered** (HTTP 200, console captured).
> - Protected routes (`/dashboard`, `/profile`, `/book`, `/admin/*`) were **not** pixel-tested with a live session (no authenticated browser session available in this environment). Their findings are **source-level** and marked as such.
> - **8-viewport pixel testing was NOT performed** — the available tooling does not support per-viewport screenshots. Responsive findings are derived from **code analysis** (grid definitions, overflow wrappers, fixed widths, `max-w` constraints) and are labeled "code-analyzed," not "pixel-tested."

---

## 1. Executive Summary

The application is functionally complete and architecturally sound at the data layer (clean feature-based `domain → application → infra` separation, App Router, middleware session-gate + server-side role guard). **However, the frontend has one systemic root cause that produces most of the visible inconsistency, plus a cluster of accessibility and dead-code problems.**

**The single most important finding (P0):** the project runs **Tailwind v4** (`@import "tailwindcss"`) but its custom design tokens (`brand`, `spa`, `accent`, `success`, `danger` colors and `playfair`/`dmSans`/`geist` fonts) live in a **JS `tailwind.config.ts` that is never loaded** — there is no `@config` directive in `globals.css`. **Verified against the built CSS:** the classes `.bg-spa-cream`, `.bg-brand-500`, `.text-spa-charcoal`, `.font-display`, etc. **do not exist in the compiled output.** Every component that relies on these tokens is silently rendering with no style. This is the root cause of the "why does the brand color not appear" class of inconsistencies.

**Secondary systemic finding (P1):** the codebase has **two divergent visual systems** that coexist:
- Public/customer pages: `slate-*` neutrals + **`sky-600`** primary CTAs (written inline).
- Admin pages: `stone-*` neutrals + **`stone-800`** primary buttons.
- The shared `Button` component defines primary as `stone-800`, but **most pages bypass it** and write inline `bg-sky-600` buttons. So the "primary action" color differs by screen and the shared component does not reflect the actual visual language.

**Accessibility (P1):** raw `<button>` elements (the majority of interactive controls) have **no `focus-visible` ring**, so keyboard users lose their position on most screens. `ConfirmDialog` and the mobile drawers have **no focus trap, no `aria-modal`, no Escape handling**.

**Technical debt (P2):** **11 components have zero importers** (dead code), plus a **duplicate `ProfileForm`** and **two overlapping admin messages routes**.

**Performance (P2):** the root layout is `force-dynamic` and calls `requireCurrentUser()` on **every** request, producing a Supabase round-trip and a logged `AuthSessionMissingError` on every anonymous page hit.

**Verdict:** The app is maintainable and safe, but the frontend is **not a coherent design system** — it is a collection of per-page inline styles over a partially-dead token layer. The highest-leverage fix is wiring the design tokens into Tailwind v4 correctly, then consolidating the two color systems and routing all controls through the shared components.

---

## 2. Application Route Inventory

| # | Route | Category | Layout | Auth | Rendering | Inspection status |
|---|-------|----------|--------|------|-----------|-------------------|
| 1 | `/` | Public | Root | None | Server (force-dynamic) | Source + live render ✓ |
| 2 | `/services` | Public | Root | None | Server | Source ✓ |
| 3 | `/services/[id]` | Public | Root | None | Server | Source ✓ |
| 4 | `/about` | Public | Root | None | Server | Source ✓ |
| 5 | `/contact` | Public | Root | None | Server | Source ✓ |
| 6 | `/therapists/[id]` | Public | Root | None | Server | Source ✓ (orphaned — see F-011) |
| 7 | `/auth/login` | Auth | Root | None | Client | Source ✓ |
| 8 | `/auth/register` | Auth | Root | None | Client | Source ✓ |
| 9 | `/auth/reset-password` | Auth | Root | None | Client | Source ✓ |
| 10 | `/auth/reset-password/confirm` | Auth | Root | None | Client | Source ✓ |
| 11 | `/auth/setup` | Auth | Root | Session | Client | Source ✓ |
| 12 | `/auth/callback` | Auth (route handler) | — | OAuth | Server | Source ✓ |
| 13 | `/dashboard` | Customer | Root | Customer | Server | Source ✓ (not live-session tested) |
| 14 | `/book` | Customer | Root | Customer | Server + client wizard | Source ✓ |
| 15 | `/profile` | Customer | Root | Customer | Server + client forms | Source ✓ |
| 16 | `/admin` | Admin | AdminLayout | Admin | Server | Source ✓ (not live-session tested) |
| 17 | `/admin/bookings` | Admin | AdminLayout | Admin | Client | Source ✓ |
| 18 | `/admin/therapists` | Admin | AdminLayout | Admin | Client | Source ✓ |
| 19 | `/admin/services` | Admin | AdminLayout | Admin | Client | Source ✓ |
| 20 | `/admin/schedule` | Admin | AdminLayout | Admin | Client | Source ✓ |
| 21 | `/admin/messages` | Admin | AdminLayout | Admin | Client | Source ✓ |
| 22 | `/admin/settings` | Admin | AdminLayout | Admin | Client | Source ✓ |
| 23 | `/messages` | Admin (misplaced) | AdminLayout | Admin | Client | Source ✓ (duplicate of #21 — see F-010) |
| 24 | `*` (404) | Error | Root | — | Server | Source ✓ |
| 25 | `error.tsx` / `global-error.tsx` | Error | — | — | Client | Source ✓ |
| 26 | `loading.tsx` ×3 (admin, admin/bookings, dashboard) | Loading | — | — | Server | Source ✓ |

**API routes (out of visual scope, listed for completeness):** `/api/auth/*`, `/api/booking/*`, `/api/admin/*`, `/api/services`, `/api/therapists/[id]`, `/api/settings`, `/api/contact`, `/api/profile/*`.

**Middleware boundaries:** `middleware.ts` matches `/dashboard/*`, `/profile/*`, `/book/*`, `/admin/*` → session gate (redirect to `/auth/login?next=`). Role enforcement is intentionally **not** in middleware; it lives in `requireAdmin`/`requireCustomer` in the Node runtime. This is a reasonable, defensible boundary.

**Gap:** `/messages` (route #23) is inside the `(admin)` route group (so `AdminLayout` + `requireAdmin` guard it) but is **not** under the `/admin` URL prefix and is **not** in the middleware matcher. It is reachable and protected, but it is an inconsistent, undocumented duplicate of `/admin/messages`.

---

## 3. Route-by-Route Inspection Results

### Public
- **`/` (Home):** `PageHero` + `SectionWrapper` grid + `ServiceCard` + `MapEmbed`. Clean. **Issues:** `PageHero` uses dead `from-brand-50` gradient + dead `font-display` (F-001); `MapEmbed` iframe lacks `title` (F-013); body `bg-spa-cream` is dead so the page is white, not cream (F-001).
- **`/services`:** Category filter chips (sky-600 active), `ServiceCard` grid `sm:grid-cols-2 lg:grid-cols-3`, empty state. Responsive grid is correct. **Issue:** empty-state secondary text `text-slate-400` fails contrast (F-014).
- **`/services/[id]`:** Gallery grid, therapist list, `MapEmbed` with **hardcoded** SF coordinates/address (not from settings — inconsistent with Home which uses settings). **Issue:** hardcoded map data diverges from site settings (data-consistency, P3).
- **`/about`:** Team grid, certifications. **Issue:** does **not** link to `/therapists/[id]` (0 links), so detail pages are unreachable (F-011).
- **`/contact`:** `ContactForm` (raw inputs, sky-500 focus) + `MapEmbed`. **Issues:** bypasses shared `Input`/`TextArea` (F-003); iframe no `title` (F-013).
- **`/therapists/[id]`:** **Orphaned.** No index page, no inbound links. Contains `await await params` (double-await, F-011) and a bare-paragraph not-found state (F-024).

### Auth
- **`/auth/login`:** Tabs (Magic Link / Password), `Input`, `Button`, `OAuthButtons`. Uses `resolveSafeRedirectPath` (correct). **Issues:** `window.location.href` full reload on success (F-023); tab buttons are raw (no focus ring, F-004).
- **`/auth/register`:** **Inconsistent safe-redirect** — uses `next.startsWith("/")` instead of `resolveSafeRedirectPath` (F-012).
- **`/auth/reset-password`, `/confirm`:** Consistent. Confirm page parses tokens from URL hash (security note: tokens in hash are not logged, acceptable).
- **`/auth/setup`:** **Third visual system** — uses `gray-*` + `indigo-600` (neither sky nor stone). A profile-setup screen that looks like a different product (F-002).

### Customer
- **`/dashboard`:** `PageHero` + summary strip + upcoming/past lists + `CancelBookingButton`. **Issues:** dead `bg-brand-50` CTA panel + `text-spa-charcoal` heading (F-001); `en-KE` locale for one date only (F-021); past-visits `<details>` is fine.
- **`/book`:** `BookingWizard` (client, React Query). Step indicator + slot chips all inline (sky-600), duplicating the unused `StepIndicator`/`TimeSlotGrid` components (F-009).
- **`/profile`:** Uses `components/profile/ProfileForm` + `ChangePasswordForm`. **A second, unused `app/(customer)/profile/ProfileForm.tsx` exists** (F-009). Raw inputs, sky-500 focus (F-003).

### Admin
- **`/admin` (dashboard):** **Non-responsive `grid grid-cols-3`** for stat cards and action links (F-007). At 320px, three cards are cramped.
- **`/admin/bookings`:** 7-column table in `overflow-x-auto` (acceptable, no card fallback — F-015). Filters are raw inputs. Row actions are raw text buttons (no focus ring, F-004). View dialog is inline (not `ConfirmDialog`), no focus trap (F-005).
- **`/admin/therapists`, `/services`:** Tables + inline edit modals (no focus trap, F-005). **Issue:** `handleToggleActive` on therapists is a **local-only no-op** (UI toggles but no API call) — a functional inconsistency vs services which does call the API (P2, functional).
- **`/admin/schedule`:** Table + inline create/edit modal. Uses `sv-SE` time locale (F-021). "Edit" is a delete+recreate (data-loss risk if the POST fails after the DELETE — P2 functional).
- **`/admin/messages`:** List, read toggle, delete via `ConfirmDialog`. **Duplicate** of `/messages` (F-010).
- **`/admin/settings`:** Uses `stone-800` Save button (matches `Button` primary, unlike other admin pages). Raw inputs. `ImageUpload` (well-built, drag-drop, progress).

### Error / Loading / Empty / 404
- **`error.tsx` / `not-found.tsx`:** Consistent `SectionWrapper` + slate-900 button. Good.
- **`global-error.tsx`:** Inline `style={}` (no Tailwind) — correct for a root-level error where CSS may not have loaded.
- **`loading.tsx` ×3:** `animate-pulse` skeletons, consistent.
- **Inconsistency:** the *therapist detail* not-found is a bare `<p className="text-red-600">` (F-024), and the *dashboard* error is a red box (different pattern). Three different "failure" patterns exist.

---

## 4. Viewport Coverage Matrix

| Viewport | Tested? | Basis |
|----------|---------|-------|
| 320×568 | Code-analyzed | Admin `grid-cols-3` (F-007); tables `overflow-x-auto`; `max-w-6xl px-4` |
| 360×800 | Code-analyzed | Same |
| 390×844 | Code-analyzed | Same |
| 430×932 | Code-analyzed | Same |
| 768×1024 | Code-analyzed | `md:` breakpoints (navbar, grids) |
| 1024×768 | Code-analyzed | `lg:grid-cols-3` cards |
| 1366×768 | Code-analyzed | `max-w-6xl` (1152px) centers content |
| 1920×1080 | Code-analyzed | `max-w-6xl` caps width (no full-bleed) |

**Live-render verified:** `/` at default desktop viewport (HTTP 200, console captured).
**Not performed:** pixel-level screenshots at each of the 8 viewports (tooling limitation — stated honestly per constraint #10/#11).

**Responsive findings from code analysis:**
- **Good:** card grids use `sm:/lg:` steps; tables wrapped in `overflow-x-auto`; navbar collapses to `MobileMenu` at `md`; admin sidebar collapses to drawer at `md`.
- **Defect (F-007):** admin dashboard stat/action grids are hard `grid-cols-3` with no `sm:` fallback → cramped ≤ 380px.
- **Defect (F-015):** admin tables rely on horizontal scroll only; no responsive card/stacked layout for mobile.
- **Observation:** `max-w-6xl` (1152px) is the global cap; on 1920px there is large empty margin — acceptable, but per-page `max-w-2xl/3xl/4xl` overrides create inconsistent content widths (F-017).

---

## 5. Mobile Responsiveness Findings

| ID | Route | Issue | Severity |
|----|-------|-------|----------|
| F-007 | `/admin` | Stat + action grids are `grid-cols-3` (non-responsive) | P1 |
| F-015 | `/admin/*` tables | Horizontal-scroll only; no card fallback | P2 |
| — | `/book` | `BookingWizard` step labels use `justify-between` over `flex-1` circles; labels can drift from circles at 320px | P3 |
| — | all | `max-w-6xl px-4` gutters consistent; no horizontal overflow detected in code | OK |

---

## 6. Colour Consistency Findings

### 6.1 Colour architecture (as-is)
- **Tailwind v4** via `@import "tailwindcss"` + `@theme inline` (only `--color-background`, `--color-foreground`, fonts).
- **`tailwind.config.ts`** defines `brand.500`, `spa.cream`, `spa.charcoal`, `accent.500`, `success.500`, `danger.500`, and fonts `playfair/dmSans/geist` — **none of which are loaded** (no `@config`).
- **De-facto palette in use:** Tailwind built-ins — `slate`, `stone`, `sky`, `emerald`, `amber`, `red`, `gray`, `indigo`.

### 6.2 Confirmed dead tokens (verified in compiled CSS)
| Token / class | Used in | Compiled? |
|---------------|---------|-----------|
| `bg-spa-cream` | `layout.tsx` body, `SectionWrapper` | **No** |
| `text-spa-charcoal` | `PageHero` h1, dashboard CTA | **No** |
| `bg-brand-500` / `border-brand-500` / `text-brand-600/700` / `bg-brand-50` | `Badge`, `Input`, `TextArea`, `Select`, `StepIndicator`, `TimeSlotGrid`, `PageHero` gradient, dashboard CTA panel | **No** |
| `font-display` | `PageHero` h1 | **No** |
| `accent-500`, `success-500`, `danger-500` | (none) | n/a (unused) |

**Impact:** the "available" `Badge`, all form focus rings in shared components, the step indicator, selected time-slot chips, the hero gradient, and the body cream background **all render unstyled** (fall back to inherited/white). This is the dominant source of "inconsistent / missing" brand color.

### 6.3 Inconsistent semantic colours (live, not dead)
| Semantic purpose | Colour used | Where |
|------------------|-------------|-------|
| Primary CTA | **`sky-600`** | ServiceCard, ContactForm, ProfileForm, wizard Next, therapist "Book now", map "Get Directions" |
| Primary CTA | **`stone-800`** | `Button` component, admin settings Save, `PageHero` CTA, EmptyState |
| Primary CTA | **`gray-900`/`indigo-600`** | `/auth/setup` |
| "Add" admin button | `sky-600` | therapists/services "Add" |
| New-slot button | `emerald-600` | schedule "New Time Slot" |
| Success | `emerald-*` | toasts, badges, confirm |
| Warning/pending | `amber-*` | badges, slot-lock banner |
| Error | `red-*` | badges, error boxes |
| Muted text | `slate-500` / `slate-600` / `stone-500/600/700` | mixed across screens |

**Conclusion:** there is **no single primary colour**. `sky-600`, `stone-800`, and `indigo-600` all act as "primary" on different screens. Neutrals split between `slate` (public/customer) and `stone` (admin). This is the second systemic inconsistency after the dead tokens.

### 6.4 Contrast (WCAG 2.2 AA)
- `text-slate-400` on white ≈ **2.8:1 → FAIL** (used: empty-state secondary copy, "No img" placeholder, admin empty-state hints). (F-014)
- `text-slate-300` (disabled calendar days) — intentionally low, acceptable for disabled.
- `sky-600`/`stone-800`/`emerald-700`/`red-700` on white — all pass for normal text.
- `text-slate-500` on white ≈ 4.6:1 — passes AA normal, borderline for small text.
- **Dead-token risk:** once `brand`/`spa` tokens are wired in, `text-brand-600` on `bg-brand-50` (Badge "available") must be re-checked for contrast.

---

## 7. Design System Assessment

- **No coherent token layer.** The intended tokens (brand/spa/accent) are dead; the live palette is ad-hoc Tailwind built-ins chosen per file.
- **No single source of truth for "primary."** Three different primary colours.
- **Two neutral families** (slate vs stone) split by section.
- **Radius scale inconsistent:** `rounded-md` (inputs), `rounded-lg` (some admin), `rounded-xl` (cards), `rounded-2xl` (admin tables/sections), `rounded-3xl` (PageHero), `rounded-full` (pills/buttons) — no documented scale (F-016).
- **Spacing/gutter inconsistent:** global `max-w-6xl px-4`, but per-page `max-w-2xl/3xl/4xl` overrides (F-017).
- **Recommendation:** (a) wire tokens into v4 via `@theme` (or `@config`), (b) pick ONE primary + ONE neutral family, (c) document a radius + spacing scale, (d) route all controls through shared components. Do **not** introduce a new UI library (constraint #2).

---

## 8. Shared Component Assessment

| Component | Status | Problem |
|-----------|--------|---------|
| `Button` | Exists, 4 variants | Primary = `stone-800`, **bypassed** by inline `sky-600` buttons everywhere; has good `focus-visible:ring` |
| `Input` / `TextArea` / `Select` | Exist, a11y-correct | Focus ring uses **dead** `brand-500`; **bypassed** by raw inputs (sky-500 focus) in Contact/Profile/admin forms |
| `Card` | Exists | Default `role="region"` (unnecessary landmark, F-018) |
| `Badge` | Exists | `role="status"` (unnecessary live region, F-019); "available" uses dead `brand` tokens |
| `Toast` | Exists, **well-built** | Portal, ARIA live, timer cleanup — the best component in the set |
| `ConfirmDialog` | Exists | **No focus trap / `aria-modal` / Escape** (F-005); close "×" has no `aria-label` |
| `EmptyState` | Exists | Good; secondary text `slate-400` contrast (F-014) |
| `Skeleton` / `Spinner` | Exist | `Spinner` uses **dynamic `h-${size}`** → invisible at size 5 (F-006) |
| `Avatar` | Exists | Static sm/md/lg fine; numeric size uses dynamic `h-${size}` (fragile) |
| `SectionWrapper`, `PageHero`, `SpaNavbar`, `SpaFooter`, `MobileMenu`, `AdminSidebar` | Exist | Navbar/footer good; drawers lack focus management (F-005) |

**Dead components (0 importers — verified):** `BookingRow`, `ScheduleViewer`, `TherapistsList`, `TimeSlotForm`, `AdminBreadcrumb`, `TimeSlotGrid`, `StepIndicator`, `PriceTag`, `RatingStars`, `DatePicker`, `ErrorBoundary`. **Plus** an unused duplicate `app/(customer)/profile/ProfileForm.tsx`. (F-009)

**Key architectural smell:** the shared `StepIndicator`/`TimeSlotGrid`/`Input`/`Button` exist but the pages that need them (`BookingWizard`, forms) instead write **inline** equivalents — so the shared layer is not actually the source of truth. This is the root cause of the styling divergence.

---

## 9. Accessibility Findings (WCAG 2.2 AA)

| ID | Issue | Severity |
|----|-------|----------|
| F-004 | Raw `<button>` elements (ServiceCard, admin rows, wizard nav, tabs, chips) have **no `focus-visible` ring** → invisible keyboard focus | P1 |
| F-005 | `ConfirmDialog` + mobile drawers: no focus trap, no `aria-modal`, no Escape, no focus restore; "×" close buttons lack `aria-label` | P1 |
| F-013 | `MapEmbed` `<iframe>` has no `title` (iframes require an accessible name) | P2 |
| F-014 | `text-slate-400` muted text ≈ 2.8:1 (fails AA) | P2 |
| F-018 | `Card` default `role="region"` without accessible name | P3 |
| F-019 | `Badge` `role="status"` (live region) on static badges → spurious announcements | P3 |
| F-020 | No `motion-reduce` variants; `animate-spin`/`pulse`/`transition` always run | P3 |
| — | **Good:** form labels + `aria-describedby`/`aria-invalid` in shared `Input`; `aria-live` error banners; `aria-pressed` on calendar; `aria-busy` on submit buttons; toast ARIA; `alt`/`aria-label` on images; `aria-label` on hamburger | — |

**Net:** the *shared* components are largely a11y-correct, but the *inline* controls that actually dominate the UI are not. The fix is to route inline controls through the shared components (which already have the correct focus/ARIA behaviour).

---

## 10. Performance & Rendering Findings

| ID | Issue | Severity |
|----|-------|----------|
| F-008 | Root layout `export const dynamic = "force-dynamic"` + `requireCurrentUser()` on **every** request → Supabase round-trip + logged `AuthSessionMissingError` per anonymous hit (confirmed in live console) | P2 |
| — | `OAuthButtons` calls `createBrowserClient()` on **every render** (not memoized) | P3 (F-022) |
| — | `QueryProvider` mounted app-wide but only `useBookingWizard` consumes React Query | P3 |
| — | Images use `next/image` with `fill` + explicit containers (CLS-safe); map iframe `loading="lazy"` | OK |
| — | No `next/dynamic` code-splitting of the admin client pages (all admin pages are client components loaded eagerly) | P3 |
| — | Admin tables render all rows client-side (no virtualization) — fine at current scale | OK |

**Confirmed via live console:** the only runtime error on `/` is the *expected-but-logged* `AuthSessionMissingError` from the root layout's `requireCurrentUser().catch(() => null)` — it is caught (page renders), but it is logged on every anonymous request (log noise + a wasted round-trip).

---

## 11. Interaction & UI-State Findings

| Control | Default/Hover | Focus | Disabled | Loading | Notes |
|---------|---------------|-------|----------|---------|-------|
| `Button` (shared) | ✓ | ✓ ring | ✓ opacity | ✓ `aria-busy` | Good |
| Raw inline buttons (most of UI) | ✓ | **✗ none** | ✓ (some) | mixed | F-004 |
| `Input` (shared) | ✓ | ✓ (dead brand token → none) | — | — | F-001/F-003 |
| Raw inputs (forms) | ✓ | ✓ sky-500 | — | — | inconsistent vs shared |
| `ConfirmDialog` | ✓ | **✗ no trap** | — | — | F-005 |
| Time-slot chips | ✓ selected state | **✗** | — | — | inline, no focus ring |
| Calendar days | ✓ | **✗** | ✓ | — | `aria-pressed` good |
| Toast | ✓ | ✓ dismiss btn | — | — | Good |
| Empty states | ✓ | — | — | — | contrast (F-014) |

**State consistency:** loading (skeletons/spinners), success (toasts), and error (red boxes) are *mostly* consistent, but the three different not-found/error patterns (F-024) and the split focus behaviour (shared vs inline) break the "predictable UI behaviour" goal.

---

## 12. Root-Cause & Cross-Page Analysis (grouped)

**RC-1 — Dead Tailwind v4 token layer (F-001).**
One misconfiguration (no `@config`/`@theme` for custom tokens) silently disables every `brand-*`, `spa-*`, `font-display` style app-wide. *Fixing this one file resolves the bulk of "missing/inconsistent brand color."*

**RC-2 — Two visual systems + bypassed shared components (F-002, F-003, F-004).**
Public/customer = `slate`+`sky`; admin = `stone`; auth-setup = `gray`+`indigo`. Pages write inline controls instead of using `Button`/`Input`, so the shared a11y/styling is not applied. *Root fix: one primary + one neutral, and mandate the shared components.*

**RC-3 — Accessible-dialog gap (F-005).**
`ConfirmDialog` and both drawers were built for mouse-only interaction. *One shared focus-trap hook fixes all three.*

**RC-4 — Dead code & duplication (F-009, F-010, F-011).**
11 unused components, a duplicate `ProfileForm`, two messages routes, an orphaned therapist detail. *Debt that will confuse future contributors.*

**RC-5 — Per-request auth in root layout (F-008).**
`force-dynamic` + `requireCurrentUser()` in `layout.tsx` couples every page to a session fetch. *Move the navbar's user fetch to the navbar (client) or memoize; drop `force-dynamic` where pages can be static.*

---

## 13. Prioritized Issue Register

| ID | Sev | Route(s) | Category | Description | Root cause | Affected components | Recommendation | Regression risk |
|----|-----|----------|----------|-------------|------------|---------------------|----------------|-----------------|
| F-001 | **P0** | All | Colour/Arch | Custom tokens (`brand`,`spa`,`accent`,fonts) never compiled — no `@config` in v4 | Tailwind v4 + JS config not wired | `Badge`,`Input`,`TextArea`,`Select`,`StepIndicator`,`TimeSlotGrid`,`PageHero`,dashboard,`layout` | Add tokens to `@theme` (or `@config "./tailwind.config.ts"`); verify in built CSS | Re-colors many surfaces — visual QA needed |
| F-002 | P1 | App-wide | Colour | Three "primary" colours (sky/stone/indigo) + two neutral families | Per-file ad-hoc palette | all CTAs | Define ONE primary + ONE neutral; map all screens | Visual change across app |
| F-003 | P1 | Forms | Arch | Shared `Input`/`Select`/`TextArea` bypassed; focus colour inconsistent (dead brand vs sky-500) | Inline duplication | `ContactForm`,`ProfileForm`,admin forms | Route forms through shared inputs | Focus-ring colour changes |
| F-004 | P1 | App-wide | A11y | Raw `<button>`s lack `focus-visible` ring | Inline controls | ServiceCard, admin rows, wizard, tabs, chips | Add `focus-visible:ring` or use shared `Button` | None (additive) |
| F-005 | P1 | Dialogs/drawers | A11y | `ConfirmDialog` + drawers: no focus trap/`aria-modal`/Escape; "×" no label | Mouse-only build | `ConfirmDialog`,`MobileMenu`,`AdminSidebar`,admin modals | Shared focus-trap + `role="dialog"`/`aria-modal` + Esc | Focus management behaviour |
| F-006 | P1 | App-wide | Perf/Visual | `Spinner` dynamic `h-${size}` → size 5 renders 0×0 (invisible) | Tailwind can't see dynamic classes | `Spinner` (used in Logout, Contact, Profile, wizard) | Use a size→class map (static strings) | Spinner sizing |
| F-007 | P1 | `/admin` | Responsive | Stat/action grids `grid-cols-3` non-responsive | Hard grid | admin dashboard | `grid-cols-1 sm:grid-cols-3` | Layout |
| F-008 | P2 | All | Perf | Root layout `force-dynamic` + `requireCurrentUser()` every request; logs `AuthSessionMissingError` | Session fetch in layout | `layout.tsx`,`SpaNavbar` | Move user fetch to navbar (client) / memoize; relax `force-dynamic` | Auth display timing |
| F-009 | P2 | — | Arch/Debt | 11 components with 0 importers + duplicate `ProfileForm` | Dead code | listed in §8 | Delete or wire in | None if truly unused |
| F-010 | P2 | `/messages`,`/admin/messages` | Arch | Duplicate admin messages routes; `/messages` not under `/admin` | Route duplication | two `AdminMessagesPage` | Remove `/messages` or alias; keep one | Navigation |
| F-011 | P2 | `/therapists/[id]` | Arch | Orphaned detail page (no index, no links); `await await`; weak not-found | Unfinished feature | therapist detail | Add `/therapists` index + links, or remove; fix double-await | Navigation |
| F-012 | P2 | `/auth/register` | Security/Consistency | Register uses weak `next.startsWith("/")`; login uses `resolveSafeRedirectPath` | Inconsistent guard | register page | Use `resolveSafeRedirectPath` | Redirect behaviour |
| F-013 | P2 | `/`,`/services/[id]`,`/contact` | A11y | Map `<iframe>` missing `title` | Missing attribute | `MapEmbed` | Add `title` | None |
| F-014 | P2 | Empty states | A11y/Contrast | `text-slate-400` ≈ 2.8:1 fails AA | Too-light muted | empty states, "No img" | Bump to `slate-500`+ | None |
| F-015 | P2 | `/admin/*` tables | Responsive | Horizontal-scroll only, no card fallback | Table-only | admin tables | Add responsive stacked layout ≤ sm | Layout |
| F-016 | P3 | App-wide | Colour/Polish | Inconsistent radius (md/lg/xl/2xl/3xl/full) | No scale | all | Document + apply a radius scale | Visual |
| F-017 | P3 | App-wide | Layout | Per-page `max-w-2xl/3xl/4xl` overrides → inconsistent widths | Ad-hoc | dashboard, profile, book, settings | Standardize content width | Layout |
| F-018 | P3 | All cards | A11y | `Card` default `role="region"` (unnecessary landmark) | Default prop | `Card` | Remove default `role` | Landmark count |
| F-019 | P3 | Badges | A11y | `Badge` `role="status"` (live region) on static badges | Over-ARIA | `Badge` | Use plain `<span>` | SR announcements |
| F-020 | P3 | App-wide | A11y | No `motion-reduce` support | Missing variants | spinners, pulses, transitions | Add `motion-reduce:` | None |
| F-021 | P3 | dashboard, schedule | Consistency | Mixed date/time locales (`en-KE`,`sv-SE`,default) | Ad-hoc | dashboard, schedule | One locale helper | Date display |
| F-022 | P3 | auth | Perf | `createBrowserClient()` per render in `OAuthButtons` | Not memoized | `OAuthButtons` | Memoize client | None |
| F-023 | P3 | `/auth/login` | UX | `window.location.href` full reload on success | Full-page nav | login | Use `router.push` | Redirect |
| F-024 | P3 | `/therapists/[id]` | Consistency | Not-found is a bare `<p>`; 3 different failure patterns | Ad-hoc | therapist detail | Reuse `EmptyState`/`not-found` pattern | Visual |

**Severity counts:** P0 ×1 · P1 ×7 · P2 ×7 · P3 ×9.

---

## 14. Recommended Remediation Roadmap

> Not implemented (per constraint #1). Ordered by leverage; each phase resolves multiple findings without new abstractions.

### Phase A — Critical (P0/P1)
1. **Wire the design tokens** (F-001). Move `brand/spa/accent/success/danger` + fonts into `@theme` in `globals.css` (or add `@config`). *Acceptance:* `.bg-brand-500`, `.bg-spa-cream`, `.font-display` present in built CSS.
2. **Unify primary + neutral** (F-002). Choose one primary (recommend keeping `sky-600`, the most-used) and one neutral (`slate`); update `Button` primary, admin buttons, and `/auth/setup`. *Files:* `Button.tsx`, admin pages, `setup/page.tsx`.
3. **Mandate shared controls** (F-003, F-004). Replace inline inputs/buttons in `ContactForm`, `ProfileForm`, `ChangePasswordForm`, admin filters, and wizard nav with `Input`/`Button`/`Select` (which carry correct focus + ARIA). *Regression:* focus-ring colour shifts to the unified primary.
4. **Accessible dialogs** (F-005). Add a small `useFocusTrap` + `role="dialog"`/`aria-modal`/Escape to `ConfirmDialog`, `MobileMenu`, `AdminSidebar`, and admin modals.
5. **Fix `Spinner`** (F-006) with a static size map. *Acceptance:* size 5 visible.
6. **Responsive admin dashboard** (F-007): `grid-cols-1 sm:grid-cols-3`.

### Phase B — Design-system consistency
- Document radius + spacing + content-width scale; apply (F-016, F-017).
- Fix muted-text contrast (F-014); add `motion-reduce` (F-020).
- Normalize date/time locale (F-021).

### Phase C — Component architecture / debt
- Delete or wire in the 11 dead components + duplicate `ProfileForm` (F-009).
- Collapse duplicate messages route (F-010).
- Fix or remove orphaned therapist detail + add index (F-011).
- Remove `Card` default `role` and `Badge` `role="status"` (F-018, F-019).

### Phase D — Admin & complex interfaces
- Responsive table/card fallback (F-015).
- Make therapist "Activate/Deactivate" actually call the API (currently a local no-op) — **functional** fix.
- Make schedule "Edit" atomic (avoid DELETE-then-POST data loss).

### Phase E — Accessibility & performance
- Move user fetch out of root layout / drop `force-dynamic` (F-008).
- Add `title` to map iframe (F-013).
- Memoize `OAuthButtons` client (F-022); use `router.push` on login (F-023).

**Required tests per phase:** existing Vitest suite (`npm test`) + `npm run typecheck`; manual a11y pass (keyboard-only, screen-reader smoke) for Phases A/C/E; visual regression screenshots for Phases A/B.

---

## 15. Regression Testing Strategy

1. **Build gate:** after token wiring (F-001), assert the previously-dead classes exist in `.next/static/**/*.css` (grep in CI).
2. **Unit:** keep `tests/` green (auth, booking, validation, safeRedirect). Add a test that `resolveSafeRedirectPath` is the single redirect guard (F-012).
3. **Component a11y:** add Testing Library checks — dialog traps focus, Escape closes, raw buttons expose a focus style (F-004/F-005).
4. **Visual regression:** capture `/`, `/services`, `/admin`, `/book` at 320 / 390 / 768 / 1366 before and after Phases A–B to catch unintended re-colouring.
5. **Manual matrix:** keyboard-only walk of the booking wizard + one admin CRUD flow; screen-reader (VoiceOver/NVDA) smoke on a form + the confirm dialog.
6. **Performance:** confirm `/` no longer logs `AuthSessionMissingError` for anonymous users after F-008; check LCP unaffected by token changes.

---

*End of audit. No source code was modified.*
