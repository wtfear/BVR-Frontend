# Session State — `BVR-frontend`

Current handoff snapshot for Bangaru Vakili Frontend (`wtfear/BVR-Frontend`). Update this file on every milestone commit.

---

## 1. Repository & Verification Snapshot

- **Branch:** `main`
- **Previous Verified HEAD:** `1bd8135` (`fix(api): send JSON empty body on DELETE and fix AdminReports CSV refresh path`) — current milestone commit (`feat(admin): align AdminCustomersPage with finalized A-8 and A-26 backend contracts`) verified cleanly on `main`.
- **Working Tree Policy:** `.env.local` untouched and gitignored; local verification/reference files stay untracked/gitignored.
- **Verified `npm run verify` Output:**
  - `npm run typecheck`: PASS (`tsc --noEmit`, `0` errors)
  - `npm run test`: **9 / 9 suites passed, 31 / 31 tests passed** (`vitest run`, `jsdom` + mocked transport/`fake-indexeddb`)
  - `npm run build` + `npm run verify:bundle`: **PASS** — Customer `/` initial bundle `334.03 KiB` raw | **`97.79 KiB` gzipped** (`limit 115.00 KiB`) | **`84.25 KiB` Brotli** (`limit 95.00 KiB`), `dexie` and `qrSvg.tsx` isolated to `delivery-*`, zero `ZodError`, zero external CDN URLs, `<meta name="referrer">` present, PWA shell assets verified.
- **Verified `node scripts/visual-qa.mjs` Output (from `0e21793`, no UI edits since):**
  - **33 / 33 screens PASS** against built `dist/` (`vite preview`) + mocked `/api/*` at `390×844` and `1366×768`: `0` `pageerror`, `0` `console.error`, `0` failed assets, `0` horizontal overflow, KDS zero-PII verified, all touch targets (`44px`/`56px`/`64px`/`72px`) verified.

---

## 2. Completed Phases (Summary)

- **F0:** Vite + React 19 + TypeScript + Tailwind v4 theme, pure-TS DTOs (`src/api/types.ts`), `apiClient`, `BvrSseClient`, `I18nProvider`, 7-state UI primitives, `wouter` lazy portal router.
- **F1:** Customer menu (`#1`–`#3`), bilingual `EN | తెలుగు`, Veg toggle, 3-chip inline vs 4+ `PortionSheet`, MOV (`₹149`) / free-delivery (`₹399`) progress bar, Checkout (`#4`–`#11`), Cashfree lazy SDK, Turnstile COD OTP, DPDP consent, `A-12` clear.
- **F2 + `AUD-01`–`AUD-10`:** Order tracker (`#13`, 3-step `PRINTER_KOT` vs 5-step `KDS`), 4-digit Delivery PIN + `#15` WhatsApp Turnstile re-auth (`#14`), GST invoice (`#16`), ratings (`#17`), `/pay/doorstep` (`A-23`), My Orders drawer (`A-11`), 5 legal pages, security/contract audit patches.
- **F3:** Staff auth & `/pair` Crockford device pairing, Admin 2FA (`A-13`/`A-14`), `pin_change_required`, ST-13 Counter Live Board (`#26`–`#39`), `KOT_PRINT_ALERT` E26 fallback, verbal cancel gate, rider dispatch + `E5` custody, settlements, Quick OOS drawer, history.
- **F4:** Delivery Boy PWA (`#40`–`#49`), `>= 56px` touch targets, orange hatched COD vs green Prepaid cards, pure-TS SVG QR (`qrSvg.tsx`), Dexie offline handover queue + `422 INVALID_OTP_CASH_RECORDED` & `409 ASSIGNMENT_REVOKED` recovery, zero-PII history.
- **F5a & F5b:** Kitchen KDS Phase 2 (`>= 64px` actions, 5s `UNDO` packing guard, Web Audio chimes, `>= 72px` bilingual Telugu Cancel Alert Overlay) + 9-view Admin Console (`/admin/*` with radius zones, ASCII print config validation, DPDP lookup/`ANONYMIZE`, OTP-gated Recovery Codes).
- **F6, F7 & Visual Polish:** 8-sector + PWA Vitest suite, `verify-bundle.mjs` gate, Network-First `public/sw.js`, brand icons, 33-screen Visual QA polish (`P1`/`P2`), responsive `BVR` mobile wordmark, checkout debounce guard, and `.env.local` KYC legal wiring (`73d973f`), plus Claude Code handoff docs (`3e80194`).
- **Backend CSRF & CSV Refresh Fixes (`1bd8135`):** Updated `apiClient.delete` to send `{}` (`Content-Type: application/json`) for Fastify CSRF/JSON body parity (`#20`, `#53`, `#56`, `#59`, `#62`, `#79`) and updated `AdminReportsPage.tsx` GST CSV `401` retry to call `POST /api/auth/staff/refresh` with `Content-Type: application/json` and `'{}'`, covered by Vitest assertions (`31/31` passing).
- **Admin Customers Contract Alignment (`A-8` / `A-26`):** Aligned `AdminCustomersPage.tsx`, `src/api/types.ts`, `src/__tests__/adminPortal.test.tsx`, and `scripts/visual-qa.mjs` with finalized backend Slice 2.14c/2.15 contracts (`POST /api/admin/customers/lookup` strict `{ phone } | { display_code }` union + `customer: null` empty state, `PATCH /api/admin/customers/:id` `{ is_blocked, reason }`, and `#76` `open_orders > 0` hint).

---

## 3. Remaining Pre-Launch Blockers

1. **Backend Route Sync & `AUD-03` Cookie Fallback (`wtfear/BVR`):**
   - Implement/merge backend Slices `2.14`–`2.16` covering provisional routes (`A-1` `/admin/store/schedules`, `A-2` `/admin/store/date-overrides`, `A-3` `/admin/store/overrides`, `A-4` `/admin/device-tokens`, `A-7` `/refunds`, `A-8` `/admin/customers`), which currently show graceful `PendingEndpointNotice` on `404`/`501`.
   - Ensure backend `#13` (`GET /api/orders/:id/public-status`) and `#17` (`POST /api/orders/:id/rating`) accept `ngr_cust_sess` / `ngr_order_sess` cookies when `?t=` is omitted from `MyOrdersDrawer` (`A-11`), matching the frontend `AUD-03` cookie-fallback change.
2. **Live End-to-End Integration Testing (`wtfear/BVR`):**
   - Verify full flow against live Fastify + PostgreSQL + `pg-boss`: real Cashfree checkout + `#12` polling, `#15` WhatsApp OTP re-auth, `131042` alert simulation (`A-24`/`A-25`), ST-13 thermal printer WSS E26 fallback, SSE `Last-Event-ID` replay, and physical mobile SW offline boot on `/delivery`.
3. **Production Deployment Environment Config:**
   - Supply live `VITE_CASHFREE_MODE=production`, live `VITE_TURNSTILE_SITE_KEY`, and verified production `VITE_MERCHANT_*` / `VITE_SUPPORT_*` / `VITE_GRIEVANCE_OFFICER_NAME` values in the build/CI environment (never committed). Confirm GSTIN registration status for `VITE_MERCHANT_GSTIN` before Cashfree go-live.
