# 03 — Non-Functional Requirements Specification

> **Principle:** every requirement below is **verifiable**. Where a target is a business choice rather than an engineering norm, it is marked *(provisional)* and traced to an open decision in `11`.
> **Priority:** P0 = release blocker · P1 = first post-MVP increment · P2 = scale phase.

---

## 1. Performance

| ID | Requirement | Target (measurable) | Priority |
|----|-------------|---------------------|----------|
| NFR-001 | Public page load | p75 LCP ≤ 2.5 s on 4G mobile (Moto G-class) | P0 |
| NFR-002 | API read latency | p95 ≤ 300 ms server-side for catalogue/availability | P0 |
| NFR-003 | Booking confirm latency | p95 ≤ 800 ms excluding email dispatch | P0 |
| NFR-004 | Availability response size | ≤ 200 slots per response; paginate beyond | P1 |
| NFR-005 | Client JS budget | ≤ 180 KB gzipped on the booking route | P1 |
| NFR-006 | Image weight | Hero ≤ 250 KB; service images ≤ 150 KB each, responsive `srcset` | P1 |
| NFR-007 | Search response | p95 ≤ 400 ms for ≤ 500 services | P2 |
| NFR-008 | Report query | p95 ≤ 2 s for 12-month range on ≤ 50 k bookings | P2 |
| NFR-009 | Database | All hot query paths indexed; no table scan on `bookings`/`time_slots` lists | P0 |
| NFR-010 | Caching | Public catalogue cached with stale-while-revalidate ≤ 60 s | P2 |

**Verification:** Lighthouse CI on the booking route; `k6`/`autocannon` smoke profile in CI; `EXPLAIN` review for new queries.

---

## 2. Accessibility (WCAG 2.2 AA)

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-011 | Conformance | WCAG 2.2 AA for all customer-facing and admin screens | P0 |
| NFR-012 | Keyboard | Every interactive element reachable and operable by keyboard; visible focus ring | P0 |
| NFR-013 | Focus management | Dialogs/drawers trap Tab, close on Escape, restore focus (via `useFocusTrap`) | P0 |
| NFR-014 | Contrast | Body text ≥ 4.5:1; large text ≥ 3:1; no `slate-400` on body copy | P0 |
| NFR-015 | Forms | Every input has a programmatic label; errors announced via `aria-live` and linked with `aria-describedby` | P0 |
| NFR-016 | Motion | `prefers-reduced-motion` honoured (`motion-reduce:animate-none` on spinners/skeletons) | P1 |
| NFR-017 | Zoom/reflow | Usable at 200 % zoom and 320 px width without horizontal scroll | P1 |
| NFR-018 | Screen readers | Tested with NVDA + VoiceOver on the booking wizard | P1 |

**Verification:** axe-core in CI (zero critical/serious), manual keyboard pass, one screen-reader scripted run per release.

---

## 3. Responsive design

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-019 | Breakpoints | Mobile-first; `sm 640` · `md 768` · `lg 1024` · `xl 1280` | P0 |
| NFR-020 | Data tables | Admin tables become stacked card lists below `md` | P0 |
| NFR-021 | Touch targets | ≥ 44 × 44 px interactive area | P1 |
| NFR-022 | Wizard | All 4 steps completable on a 360 × 640 viewport | P0 |
| NFR-023 | Calendar | Month grid usable without hover; tap targets ≥ 40 px | P1 |

---

## 4. Security

Aligned to **OWASP ASVS 4.0 Level 2** as the baseline; Level 3 for payment paths.

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-024 | Authorisation | Server-side check on every protected route; deny-by-default; never rely on hidden UI | P0 |
| NFR-025 | Authentication | Supabase Auth; session cookies `HttpOnly`, `Secure`, `SameSite=Lax` | P0 |
| NFR-026 | Session refresh | Middleware refreshes tokens and writes them to the response (all protected matchers, incl. `/api/booking/*`) | P0 |
| NFR-027 | Input validation | Zod on every write path; reject unknown keys where strictness matters | P0 |
| NFR-028 | CSRF | Origin/token check on state-changing requests | P0 |
| NFR-029 | Rate limiting | Auth 10/15 min; booking 20/15 min per IP; 429 + `Retry-After`; fail-open on Redis outage | P1 |
| NFR-030 | Secrets | No service-role key or provider secret in client bundles; server-only env access | P0 |
| NFR-031 | SQL injection | Parameterised queries only; no string-built SQL | P0 |
| NFR-032 | File upload | Allow-list MIME + extension, size cap, bucket scoping, randomised filenames, no SVG/HTML | P0 |
| NFR-033 | Transport | HTTPS only; HSTS; no mixed content | P0 |
| NFR-034 | Headers | CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` set | P1 |
| NFR-035 | Dependency hygiene | `npm audit` clean of high/critical; Renovate/Dependabot enabled | P1 |
| NFR-036 | Logging | Never log passwords, tokens, full card/phone data, or secrets | P0 |
| NFR-037 | Payment callbacks | Signature/verification on every provider callback; amount server-derived | P2 |
| NFR-038 | Admin elevation | Admin actions re-authenticated or short-lived elevated session *(provisional)* | P2 |

---

## 5. Data privacy (Kenya Data Protection Act 2019)

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-039 | Lawful basis | Consent captured at registration; privacy notice linked | P0 |
| NFR-040 | Data minimisation | Collect only name, email, phone, avatar; no ID numbers, no health data in MVP | P0 |
| NFR-041 | Purpose limitation | Marketing contact only with explicit opt-in (FR-110) | P1 |
| NFR-042 | Subject rights | Export and deletion path (FR-136) within 30 days | P2 |
| NFR-043 | Retention | Bookings retained 7 years (tax); marketing data deleted on opt-out | P2 |
| NFR-044 | Processors | Data-processing agreements with Supabase, Resend, Upstash, M-PESA | P1 |
| NFR-045 | Cross-border | Document where data is stored; confirm adequacy for non-KE regions | P2 |
| NFR-046 | Breach handling | Documented 72-hour notification runbook | P1 |

---

## 6. Reliability & availability

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-047 | Uptime | 99.9 % monthly for public + booking paths *(provisional)* | P1 |
| NFR-048 | Error rate | < 0.5 % of requests 5xx over 5 min window | P1 |
| NFR-049 | Graceful degradation | Email down → booking still succeeds; Redis down → rate limit off; DB down → friendly error page | P0 |
| NFR-050 | Idempotency | Confirm and cancel are safe to retry without duplicate side effects | P0 |
| NFR-051 | Data consistency | No booking without a consumed slot; no double-consumed slot (DB-enforced) | P0 |
| NFR-052 | Timeout budget | Every outbound call has an explicit timeout (≤ 10 s) | P1 |

---

## 7. Scalability

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-053 | Load | Handle 20× current peak (design for ~50 concurrent bookings) | P2 |
| NFR-054 | Data volume | 100 k bookings, 500 services, 50 therapists without schema change | P2 |
| NFR-055 | Indexes | Composite indexes for `(therapist_id, start_time)` and `(status, start_time)` | P1 |
| NFR-056 | Stateless app tier | No server-side session state in the app; all state in Postgres/Redis | P1 |
| NFR-057 | Background jobs | Reminders/reconciliation moved to a worker when volume requires | P2 |

---

## 8. Maintainability

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-058 | Layering | 4-layer rule enforced: no `lib/infra` imports in UI; no HTTP in services | P0 |
| NFR-059 | Type safety | `tsc --noEmit` clean; no `any` in application/domain code | P0 |
| NFR-060 | Lint | ESLint clean (warnings triaged, not ignored indefinitely) | P1 |
| NFR-061 | Modularity | New feature = one route + one service module + one repo method, no 500-line files | P1 |
| NFR-062 | Docs | Every new domain concept documented in `docs/domain/` | P2 |
| NFR-063 | Naming | Shared `Button`/`Input`/`Select`/`TextArea`; no inline lookalikes | P1 |

---

## 9. Observability

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-064 | Structured logs | JSON logs with `requestId`, `userId`, `route`, `durationMs` | P1 |
| NFR-065 | Error tracking | Unhandled exceptions reported with release + user context | P1 |
| NFR-066 | Health check | `GET /api/health` (DB reachable, storage reachable) for uptime probes | P1 |
| NFR-067 | Business metrics | Counters for bookings created, locks contended, payments failed | P2 |
| NFR-068 | Audit trail | Admin mutations traceable to actor + time (FR-100) | P1 |
| NFR-069 | Alerting | Alert on 5xx spike, email failure rate, payment callback failure | P2 |

---

## 10. Error handling & UX

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-070 | Error shape | Always `{ error, code }`; stable codes; no stack traces to clients | P0 |
| NFR-071 | Retryability | 5xx and network errors are retryable with a clear message; 4xx are not auto-retried | P1 |
| NFR-072 | Empty states | Every list has a purposeful empty state with a next action | P1 |
| NFR-073 | Loading states | Skeletons (not spinners) for route transitions | P2 |
| NFR-074 | No silent failure | Every catch logs; user-visible failures surface a message | P0 |

---

## 11. Backup & recovery

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-075 | RPO | ≤ 24 h (daily backup) — *(provisional)* | P1 |
| NFR-076 | RTO | ≤ 4 h restore to a working state — *(provisional)* | P1 |
| NFR-077 | Backup scope | Postgres (schema + data) + Supabase Storage objects | P1 |
| NFR-078 | Restore drill | Documented and executed at least quarterly | P1 |
| NFR-079 | Migration safety | Every migration has a tested down/rollback path; destructive changes staged | P0 |

---

## 12. Testing

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-080 | Unit tests | All domain rules (BR-###) covered; `CI=1 npm test` green | P0 |
| NFR-081 | Coverage | ≥ 80 % lines on `lib/` (application + domain) | P1 |
| NFR-082 | Concurrency test | Two parallel confirms on one slot → exactly one 201, one 409 | P0 |
| NFR-083 | Integration | Booking happy path + cancellation against a real Postgres | P1 |
| NFR-084 | E2E | Playwright: guest→book→confirm→cancel | P2 |
| NFR-085 | Accessibility | axe-core zero serious/critical in CI | P1 |
| NFR-086 | Gate | Typecheck + lint + tests + build must pass before merge | P0 |

---

## 13. SEO & content

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-087 | Metadata | Unique `title`/`description` per public page; OpenGraph tags | P1 |
| NFR-088 | Structured data | `LocalBusiness` + `Service` JSON-LD (spa name, address, phone, hours) | P2 |
| NFR-089 | Sitemap & robots | `sitemap.xml` generated from active services; `robots.txt` allows public, blocks `/admin`, `/api` | P1 |
| NFR-090 | Canonical URLs | Self-referencing canonical on service detail pages | P2 |
| NFR-091 | Server rendering | Public pages render content without client JS | P0 |

---

## 14. Browser & device compatibility

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-092 | Support matrix | Last 2 versions of Chrome, Edge, Firefox, Safari; iOS Safari 16+; Android Chrome 120+ | P0 |
| NFR-093 | Graceful degradation | Older browsers get functional (not identical) layout | P2 |
| NFR-094 | No horizontal scroll | 320 px → 1920 px | P1 |

---

## 15. Localisation & currency

| ID | Requirement | Target | Priority |
|----|-------------|--------|----------|
| NFR-095 | Currency | KES, `en-KE` locale, `formatPrice()` single source | P0 |
| NFR-096 | Dates | `en-GB` numeric format via `formatDate`/`formatTime` | P1 |
| NFR-097 | Time zone | `Africa/Nairobi` for all user-facing times | P1 |
| NFR-098 | Multi-currency | Not in MVP; design prices as integer minor units when added | P3 |

---

## Acceptance summary

A release is **NFR-compliant** when: NFR-001–003, 009, 011–015, 019–020, 022, 024–028, 030–033, 036, 049–051, 058–059, 070, 074, 079–080, 082, 086, 091–092, 095 are all verified green.