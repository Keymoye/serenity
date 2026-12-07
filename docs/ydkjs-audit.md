# Serenity Spa Booking — Deep JavaScript Engineering Audit (YDKJS)

**Audit date:** 2026-03-16
**Auditor:** Senior JavaScript Engineer / YDKJS methodology
**Scope:** Full-stack JavaScript behavior audit of the Serenity Spa Booking app (Next.js 16 + React 19 + TypeScript + Tailwind v4 + Supabase + Zod + React Query + Upstash + Resend)

---

## A. Executive Summary

### Overall JavaScript Implementation Quality: Good–Very Good

The codebase demonstrates mature JavaScript engineering: layered architecture, branded IDs, discriminated unions, atomic booking concurrency, Zod validation, CSRF/rate-limit guards, structured error mapping, and React Query usage. Most patterns are semantically sound.

### Most Significant Correctness Risks

1. **Timezone inconsistency** (HIGH) — UTC vs. local-timezone date handling across booking flow; off-by-one-day errors for users ahead of UTC.
2. **Missing Zod validation on availability route** (MEDIUM) — manual destructuring instead of schema validation.
3. **HTML injection in email templates** (MEDIUM) — unescaped interpolation of user-controlled data.
4. **Silent error swallowing** (LOW/MEDIUM) — empty catch blocks.

### Most Problematic JavaScript Patterns

- Timezone-unsafe date construction (`new Date(y, m, d)` → `toISOString()`).
- Duplicate `useEffect` in `useBookingWizard`.
- `useFocusTrap` re-init on every render due to unstable callback identity.

### Strong Implementation Areas

- Atomic slot locking + optimistic booking (DB-level, ownership-gated).
- Error taxonomy + API error mapping + typed `AuthError`.
- CSRF origin check, rate-limit degradation, safe redirects.

### Highest-Priority Improvements

1. Unify timezone strategy.
2. Add Zod validation to availability route.
3. Escape HTML in emails.
4. Log/handle swallowed errors.
5. Deduplicate effects; stabilize focus-trap callbacks.

---

## B. JavaScript Engineering Audit Report

### B.1 Get Started — JavaScript Foundations

#### Finding B-001: Timezone-Unsafe Date Construction (HIGH)

**Location:** `components/booking/CalendarPicker.tsx` (formatIso), `components/booking/useBookingWizard.ts` (default selectedDate), `lib/application/booking.service.ts` (day boundaries), `lib/application/admin.service.ts` (metric windows).

**Code excerpt:**
```ts
// CalendarPicker.tsx
const formatIso = (date: Date) => date.toISOString().slice(0, 10);
// new Date(2026, 2, 10) → local midnight → toISOString() → UTC
// For UTC+ users: local midnight Mar 10 = Mar 9 22:00Z → slice → "2026-03-09" (WRONG)

// useBookingWizard.ts
const [selectedDate, setSelectedDate] = useState<string>(() =>
  new Date().toISOString().slice(0, 10) // UTC date, not local
);
```

**YDKJS concept:** Date parsing, timezone conversion, UTC vs. local time semantics.

**Behavior:** `new Date(year, month, day)` creates local-midnight; `toISOString()` renders UTC. For any timezone ahead of UTC, the rendered date shifts back one day. The wizard's default date uses UTC (`toISOString().slice(0,10)`), which for users ahead of UTC yields tomorrow's date.

**Failure scenario:** A user in Nairobi (UTC+3) opens the booking wizard at 20:00 local — the default selected date is already the next day, and calendar navigation renders off-by-one dates.

**Recommendation:** Use a single canonical day-boundary strategy (spa timezone via `Intl`/`date-fns-tz`, or consistently UTC day strings).

---

#### Finding B-002: Falsy Checks and Coercion (MEDIUM/LOW)

**Location:** `lib/utils/format.ts`, `lib/application/booking.service.ts`, `components/booking/useBookingWizard.ts`.

**Observation:** Mostly disciplined use of `== null` for nullish checks (`if (price == null)`) and truthiness for required strings. One notable pattern:
```ts
const slots = await deps.timeSlotRepo.findForTherapistOnDate(...);
const bookableSlots = slots.filter(...) ?? [];
```
`Array.prototype.filter` always returns an array — the `?? []` is unreachable dead code.

**YDKJS concept:** Truthy/falsy, `==` vs `===`.

**Behavior:** Correct, though the `?? []` is misleading.

**Recommendation:** Remove unreachable fallback.

---

### B.2 Scope & Closures

#### Finding B-003: Duplicate `useEffect` in `useBookingWizard` (LOW)

**Location:** `components/booking/useBookingWizard.ts` (~line 200).

**Excerpt:**
```ts
// A fresh availability fetch starting clears any stale wizard-level error
useEffect(() => {
  if (availabilityQuery.isFetching) setLocalError(null);
}, [availabilityQuery.isFetching]);
```
**Duplicate:** the identical effect appears twice.

**YDKJS concept:** Effect dependencies, re-run semantics.

**Behavior:** Harmless functionally, but signals rushed code and doubles state-update churn.

**Recommendation:** Remove the duplicate.

---

#### Finding B-004: `useFocusTrap` Re-initialization on Every Render (MEDIUM)

**Location:** `components/ui/useFocusTrap.ts`, consumer `components/layout/AdminSidebar.tsx`.

**Excerpt:**
```ts
const handleKeydown = useCallback((e: KeyboardEvent) => { ... }, [active, containerRef, onEscape]);
useEffect(() => { ... }, [active, handleKeydown, activate]);
```
`onEscape` is an inline arrow (`() => setMobileOpen(false)`) → new identity each render → `handleKeydown` recreated → effect re-runs → cleanup restores focus then re-activates.

**YDKJS concept:** Closure freshness, dependency arrays, effect lifecycle.

**Behavior:** While the drawer is open, any parent re-render tears down and re-initializes the trap, moving focus back to the previously-focused element and then to the first focusable.

**Failure scenario:** Parent re-render (e.g., `pathname` change) while drawer open resets focus flow.

**Recommendation:** Store `onEscape` in a ref or memoize the callback in the consumer.

---

### B.3 this & Object Prototypes

#### Finding B-005: Error Class Hierarchy via `new.target` (GOOD / INFO)

**Location:** `lib/domain/errors.ts`.

**Excerpt:**
```ts
super(message);
this.name = new.target.name;
```

**YDKJS concept:** `this` binding, prototype chain, constructor invocation.

**Behavior:** Correctly preserves subclass name for `instanceof` discrimination. Next.js/SWC compiles classes properly, so `instanceof Error` works.

**Recommendation:** No change needed; good practice.

---

### B.4 Types & Grammar

#### Finding B-006: Unvalidated Type Assertion on Availability Route (MEDIUM)

**Location:** `app/api/booking/availability/route.ts`.

**Excerpt:**
```ts
const json = (await request.json()) as AvailabilityRequestBody;
const { serviceId, therapistId, date } = json;
```

**YDKJS concept:** Type assertions vs. runtime validation; TypeScript types erased at runtime.

**Behavior:** No runtime validation — malformed bodies pass through to service-level truthy checks.

**Contrast:** `app/api/booking/confirm/route.ts` correctly uses `bookingConfirmSchema.safeParse`.

**Recommendation:** Extract an `availabilitySchema` in `lib/utils/validation.ts` and use `safeParse`.

---

#### Finding B-007: Branded Types Rely on `as` Casts (LOW/INFO)

**Location:** `lib/domain/brand.ts`.

**Excerpt:**
```ts
export function toServiceId(id: string): ServiceId { return id as ServiceId; }
```

**YDKJS concept:** Type erasure; nominal vs. structural typing at runtime.

**Behavior:** Phantom-brand types are compile-time only; runtime remains plain `string`. Appropriate for internal boundaries, but DB/API rows are not validated as branded — the cast is a trust boundary.

**Recommendation:** Keep casts at boundaries; ensure Zod refinements (e.g., UUID) run before casting.

---

### B.5 Async & Performance

#### Finding B-008: Atomic Booking Flow (GOOD)

**Location:** `lib/application/booking.service.ts`, `lib/infra/supabase/timeSlot.repo.ts`, `supabase/migrations/20260304000000_add_slot_lock_ownership.sql`.

**Excerpt (ownership gate):**
```ts
const { data, error } = await supabase
  .from("time_slots")
  .update({ is_available: false })
  .eq("id", timeSlotId)
  .eq("is_available", true)
  .eq("locked_by", userId)
  .select("id")
  .maybeSingle();
return Boolean(data);
```

**YDKJS concept:** Promises, async execution, race conditions.

**Behavior:** Correct — DB-level conditional update + ownership check prevents double booking; lock RPC enforces expiry; rollback reopens slot on insert failure.

**Recommendation:** No change needed; this is a strong pattern.

---

#### Finding B-009: Sequential Email Sends After Booking (LOW)

**Location:** `lib/application/booking.service.ts` (`confirmBooking`).

**Observation:** Confirmation + admin notification + (later) cancellation alerts sent sequentially via `await`.

**YDKJS concept:** Microtask/event-loop ordering, async concurrency.

**Behavior:** Correct but could use `Promise.all` for independent sends (though email provider rate limits may argue for sequencing).

**Recommendation:** Consider parallelizing independent notifications with error isolation.

---

### B.6 ES6 & Beyond

#### Finding B-010: Modern Feature Usage (GOOD)

**Observation:** Arrow functions, template literals, destructuring, spread, optional chaining, nullish coalescing, `async/await`, `Promise.all`, `Intl`, `URL`, `FormData`, `XMLHttpRequest`.

**YDKJS concept:** Feature semantics.

**Behavior:** Used correctly throughout.

**Recommendation:** No change needed.

---

## C. JavaScript Anti-Pattern Inventory

| Anti-pattern | Location | Why it is problematic | Priority |
|---|---|---|---|
| Empty catch blocks (`catch (_err) {}`) | `lib/application/booking.service.ts` (multiple) | Errors silently swallowed; no logging; debugging blind spot | Medium |
| Duplicate `useEffect` | `components/booking/useBookingWizard.ts` | Code smell; unnecessary re-runs | Low |
| Timezone-mixed date handling | `components/booking/*`, `lib/application/*`, `lib/utils/format.ts` | Off-by-one-day bugs for UTC+ users | High |
| Unvalidated request body cast | `app/api/booking/availability/route.ts` | Bypasses schema validation boundary | Medium |
| HTML interpolation without escaping | `lib/utils/emailTemplates.ts` | Potential HTML/script injection via notes/names | High |
| Unstable callback in focus trap | `components/ui/useFocusTrap.ts`, `components/layout/AdminSidebar.tsx` | Focus restore/re-init churn | Medium |
| Dead `?? []` after `filter` | `lib/application/booking.service.ts` | Misleading defensive code | Low |
| Per-call `Intl.NumberFormat`/`toLocaleDateString` | `lib/utils/format.ts` | Unnecessary allocations | Low |

---

## D. Runtime Behavior Analysis

### D.1 Closures

- **Wizard handlers** (`handleSelectSlot`, `handleConfirm`) are recreated each render and close over fresh state — correct, though not memoized.
- **Countdown interval** depends on `[lockExpiry]` — effect re-created per change, so interval closure is fresh. Correct.
- **Focus trap** — see Finding B-004; closure freshness is handled via deps but at the cost of re-init churn.

### D.2 Object References

- React Query keys are stable (`["services"]`, etc.) — good.
- `TherapistsKey(serviceId)` inline factory — new array identity per call but used as key; React Query hashes keys structurally, so OK.

### D.3 Async Operations

- Availability → lock → confirm: server-authoritative, client optimistic. Correct sequencing.
- Email sends: sequential, best-effort with logging. Acceptable.

### D.4 State Updates

- Wizard: local state + React Query; no stale updates detected in inspected paths.

### D.5 Resource Cleanup

- XHR-based upload progress: no cleanup needed (browser-managed).
- Focus trap: cleanup removes listener + restores focus — correct, with re-init caveat (Finding B-004).

---

## E. JavaScript Engineering Quality Matrix

| Category | Rating | Evidence | Improvement Needed |
|---|---|---|---|
| Scope and closures | Good | Stable deps; one duplicate effect | Low |
| Types and coercion | Good | Branded IDs, Zod, `== null` discipline | Medium (availability route) |
| Objects and prototypes | Good | Error hierarchy via `new.target` | Low |
| Async JavaScript | Good | Atomic booking; Promise.all usage | Low |
| Error handling | Good | DomainError + mapper + AuthError | Medium (swallowed catches) |
| Memory management | Good | React Query caching, focus cleanup | Low (ImageUpload preview sync) |
| Browser APIs | Good | XHR, fetch, FormData, AbortController not used (no aborts needed) | Low |
| React interaction | Good | Hooks rules respected; focus trap caveat | Medium |
| Next.js execution | Good | Server/client boundaries respected | Low |
| TypeScript runtime safety | Good–Medium | Branded casts; unvalidated availability body | Medium |
| Performance | Good | React Query; parallel metrics | Low (Intl allocs) |
| Security | Good–Medium | CSRF, rate limit, safe redirect solid; email HTML injection | Medium |

---

## F. Prioritized Remediation Roadmap

### Critical
1. **Unify timezone handling** — single source of truth for day boundaries. *(Finding B-001)*

### High
2. **Escape HTML in email templates** — implement `escapeHtml` for user-controlled fields. *(Anti-pattern table) |
3. **Add Zod validation to availability route** — extract shared schema. *(Finding B-006)*

### Medium
4. Replace empty catch blocks with logged best-effort handling.
5. Stabilize `useFocusTrap` callback identity (ref pattern).
6. Remove duplicate `useEffect`.

### Low
7. Remove dead `?? []` fallback.
8. Hoist `Intl.NumberFormat` / `toLocaleDateString` to module constants.
9. Use `crypto.randomUUID` for reference codes.

---

## G. Testing Recommendations

1. **Timezone tests:** render `CalendarPicker` with TZ=UTC+3 and assert date strings.
2. **Stale closure tests:** focus trap re-init behavior.
3. **Promise rejection tests:** email failure paths return `EmailResult`, not throw.
4. **Race condition tests:** concurrent lock + confirm → only one wins.
5. **Out-of-order async tests:** Supabase responses resolving out of order.

---

## H. YDKJS Learning Gap Analysis

| YDKJS topic | Code demonstrates | Gap | Practical exercise on Serenity | Outcome |
|---|---|---|---|---|
| Date/Time | Mixed UTC/local | Deep | Unify to spa tz | Predictable bookings |
| Closures | Fresh handlers | Minor dup effect | Stabilize focus trap | Predictable focus |
| Async | Atomic flow | Sequential emails | Parallel independent sends | Predictable concurrency |
| Types | Branded + Zod | Runtime cast gap | Validate before cast | Runtime safety |
| Objects | Error proto | Good | — | Sound |
| Coercion | Disciplined | — | — | Sound |

---

## Inspection Coverage & Unverified Areas

- **Inspected:** Core utils, domain, application services, repos, API routes (booking subset), middleware, layouts, key components, email templates, rate limiter, tests (booking/admin/api).
- **Not fully inspected:** Remaining API routes (admin CRUD, contact, profile, settings), remaining components (ServiceForm/TherapistForm internals), Supabase RLS SQL, remaining tests, `app/(public)` pages.
- **Remaining audit work:** Complete coverage of all API routes and components; run typecheck/lint/tests for empirical verification.

---

**End of Audit Report.**
