# Bangaru Vakili Frontend — Build, Audit & Verification Log

Chronological ground-truth ledger covering Phases **F0–F7**, defensive security/contract audit (`AUD-01`–`AUD-10`), production bug fixes, verified build metrics, and remaining pre-launch items.

---

## 1. Phase F0–F7 Completion Log

| Phase | Scope Delivered | Commit |
|---|---|---|
| **Init / Design / Contracts** | Initial repo setup, Stitch prototypes & design specs, backend contracts snapshot (`docs/backend-ref/`) | `d3fa912`, `ff88993`, `7e122cd` |
| **Phase F0 — Foundation** | Vite + React 19 + Tailwind v4 theme, `src/api/types.ts` (zero Zod), `apiClient`, `BvrSseClient`, `I18nProvider`, shared 7-state UI primitives, `wouter` lazy portal shells | `0e4b351` |
| **Phase F1 — Customer Menu & Checkout** | Menu browsing (`#1`–`#3`), Veg toggle, EN/తెలుగు toggle, inline 3-chip vs 4+ `PortionSheet`, MOV (`₹149`) / free-delivery (`₹399`) progress bar, Checkout (`#4`–`#11`), Cashfree lazy SDK, Turnstile COD OTP, DPDP Rule 3 consent, returning customer autofill & `A-12` clear | `6cfe412` |
| **Phase F2 — Tracking, Doorstep UPI & Legal** | `/order/:id` tracker (`#13`, 3-step `PRINTER_KOT` vs 5-step `KDS`), 4-digit PIN + `#15` WhatsApp Turnstile re-auth (`#14`), GST invoice (`#16`), ratings (`#17`), `/pay/doorstep` (`A-23`), My Orders drawer (`A-11`), 5 Cashfree KYC pages | `6ec050c` |
| **Phase F3 — Staff Auth, Pairing & Counter** | `useStaffSession` & forced PIN change (`#21`, `#24`, `#25`), Admin 2FA/recovery (`A-13`, `A-14`), `/pair` Crockford pairing (`A-15`), Counter ST-13 board (`#26`–`#39`), `KOT_PRINT_ALERT` E26 fallback, `COUNTER_CANCEL_OVERRIDE` verbal confirmation, rider dispatch + `E5` custody, Shift Settlements, Quick OOS drawer, Order History | `606e93e` |
| **Audit & Repo Cleanup (`AUD-01`–`AUD-10`)** | Moved docs/Stitch assets under `docs/` cleanly, patched all 10 security & contract audit findings across Customer & SSE transport (detailed below) | `cd2f6e8` |
| **Updated Stitch V1 Assets** | Updated design prototype bundles | `2d7d2a9`, `dd66c14` |
| **Phase F4 — Delivery Boy PWA & Offline Queue** | Delivery PWA (`#40`–`#49`, `#12`, `#32`), `>= 56px` touch targets, orange hatched COD vs solid green Prepaid cards, pure-TS Doorstep SVG QR (`qrSvg.tsx`) + `HOSTED_URL` / `UPI_QR` support, Dexie offline queue (`db.ts`), `422 INVALID_OTP_CASH_RECORDED` PIN-only recovery, `409 ASSIGNMENT_REVOKED` cash report (`#49`), zero-PII history (`#41`) | `4d3f261` |
| **Phase F5a — Kitchen KDS Phase 2** | Removed redundant `UI_UX_V1/`, consolidated Stitch zips into `docs/design/stitch-prototypes/`, built ST-A18 KDS (`#26`, `#28`, `#29`, `#37`–`#39`) with Web Audio chimes, zero-PII enforcement, `>= 64px` buttons, 5s `UNDO` packing guard, `>= 72px` bilingual Telugu Cancel Alert Overlay | `0e81c31` |
| **Phase F5b — Admin Console** | Full 9-view Admin Console (`/admin`, `menu`, `zones`, `staff`, `refunds`, `customers`, `reports`, `ratings`, `health`) wiring `#50`–`#79`, `#33`–`#34`, `A-1`–`A-8`, `A-16`–`A-22`, SVG radius zone visualizer (`RADIUS`), `print_slip_config` ASCII validator, DPDP POST lookup & `ANONYMIZE` gate, OTP-gated Recovery Codes, graceful `404`/`501` staging notices | `15bf408` |
| **Phase F6 — Test Suite & Bundle Gate** | Initial Vitest + `verify:bundle` scaffolding (`f5eed61`), consolidated into 8 production failure-sector test files, extended 6-check bundle/security gate in `scripts/verify-bundle.mjs`, and 4 production bug fixes | `4aa3e3c` |
| **Phase F7 — Network-First PWA & Icons** | `public/sw.js` (`bvr-shell-v1`), prod SW registration in `src/main.tsx`, Royal Editorial Express SVG/PNG brand icons (`favicon.svg`, `192×192`, `512×512`, `180×180` Apple touch), extended PWA assertions in `scripts/verify-bundle.mjs` & `src/__tests__/pwa.test.ts` | `e92a23b` |
| **Visual QA & Polish (`P1` / `P2`)** | Playwright QA runner (`scripts/visual-qa.mjs`), resolved `P1` (`IST` dedup, Checkout Step 1 docked bottom bar, settled refund row lock, Delivery modal `LanguageToggle` `44px`) & `P2` (Telugu `+ జోడించు`, `390px` header wrap, clean operator labels, Zones landmark offsets, `<3s` quiet SSE reconnect) across all 33 screens | `faae43a` |
| **Mobile Header & Cart Sync Race Fix** | Added compact `BVR` mobile wordmark (`< 640px`) in `BrandWordmark` across Customer, Delivery, and Auth headers; fixed debounced `CheckoutPage.tsx` cart-sync race guard | `0e21793` |
| **Env-Wired Cashfree KYC Fields** | Typed 7 optional `VITE_MERCHANT_*` / `VITE_SUPPORT_*` / `VITE_GRIEVANCE_OFFICER_NAME` vars in `src/vite-env.d.ts`, documented empty keys in `.env.example`, wired `LegalPages.tsx` `readEnv()` with safe non-sensitive fallbacks (real details stored strictly in gitignored `.env.local`) | `73d973f` |
| **Claude Code Handoff Docs** | Added `CLAUDE.md`, `docs/SESSION_STATE.md`, and `docs/DECISIONS.md` (`FD-01`–`FD-10`) and synced commit table | `3e80194` |
| **API `DELETE` Body & CSV Refresh Fixes** | Updated `apiClient.delete` to send `body: options?.body ?? {}` (`Content-Type: application/json`), fixed `AdminReportsPage.tsx` GST CSV `401` refresh to call `POST /api/auth/staff/refresh` with `'{}'` JSON body, and added Vitest assertions (`31/31` tests passing) | `1bd8135` |
| **Admin Customers `A-8` / `A-26` Contract Sync** | Aligned `AdminCustomersPage.tsx`, `src/api/types.ts`, `adminPortal.test.tsx`, and `scripts/visual-qa.mjs` with Slice `2.14c`/`2.15` (`POST /api/admin/customers/lookup` strict `{ phone } \| { display_code }` union + `customer: null` empty state, `PATCH /api/admin/customers/:id` `is_blocked`, and `#76` `open_orders > 0` hint) | `main` (`feat(admin)`) |

---

## 2. Security & Contract Audit Resolutions (`AUD-01`–`AUD-10`, Commit `cd2f6e8`)

| ID | File(s) Patched | Resolution Implemented |
|---|---|---|
| `AUD-01` | `CheckoutPage.tsx`, `OrderReturnPage.tsx`, `format.ts` | Added synchronous `useRef` submit mutexes and attempt-scoped `Idempotency-Key` helpers (`getOrCreateScopedKey`, `shouldKeepIdempotencyKeyOnError`) reusing identical UUIDv4 keys across `502`/`503`/`504`/`GATEWAY_TIMEOUT_RETRY`/`IDEMPOTENCY_IN_PROGRESS` retries. |
| `AUD-02` | `TurnstileWidget.tsx`, `OrderTrackerPage.tsx` | Cleared Turnstile tokens on unmount/reset and issued a distinct Step 2 `<TurnstileWidget />` token for `#15` OTP submission so Step 2 never reuses Step 1's spent token. |
| `AUD-03` | `OrderTrackerPage.tsx` | Removed hard failure when `?t=` query param is absent so returning customers opening `/order/:id` from `MyOrdersDrawer` (`A-11`) authenticate cleanly via `ngr_cust_sess` / `ngr_order_sess` cookies. |
| `AUD-04` | `CheckoutPage.tsx`, `CustomerCartContext.tsx` | Extended `A-12` ("Not you? Clear saved details") to clear cart, `sessionStorage` checkout `sid`, and stored payment attempt; stripped unused `payment_session_id` from `StoredPaymentAttempt`. |
| `AUD-05` | `OrderReturnPage.tsx` | Replaced single-shot return check with bounded backoff polling (`PENDING`/`INITIATED`/`503`), switched to `wouter` `useSearch()`, fetched `/menu` when `menu_version` missing, checked `A-10 /customer/me` (`staffAuth: false`), and gated `#11` Switch to COD on `hasCustSess \|\| turnstileToken`. |
| `AUD-06` | `format.ts`, `CheckoutPage.tsx`, `OrderTrackerPage.tsx`, `DoorstepPayPage.tsx` | Added strict UUID validation (`isValidUuid`) for `:id`/`?sid=`/`?aid=`, stopped 10s polling in `OrderTrackerPage` on error states, used `encodeURIComponent` on session/address IDs, and standardized on `wouter` `useSearch()`. |
| `AUD-07` | `CheckoutPage.tsx` | Cleared `detailsResult` on Step 2 -> Step 1 transitions and cart changes; mirrored Prepaid's `PRICE_OR_ZONE_CHANGED`, `ITEM_OUT_OF_STOCK`, and `SESSION_EXPIRED` recovery inside COD submission. |
| `AUD-08` | `DoorstepPayPage.tsx` | Computed remaining doorstep countdown from `Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000))` on each tick and `visibilitychange` to eliminate background tab clock drift. |
| `AUD-09` | `src/api/sse.ts` | Removed dead named `HEARTBEAT` idle timeout that would misreport quiet connections as stale/offline (backend emits SSE `: heartbeat` comments), retaining disconnect/readyState/`navigator.onLine` watchdogs. |
| `AUD-10` | `index.html` | Added `<meta name="referrer" content="strict-origin-when-cross-origin" />`. |

---

## 3. Production Bugs Caught & Fixed (Phase F6–F7 + Visual QA Polish)

1. **`CheckoutPage.tsx` (`ITEM_OUT_OF_STOCK` Recovery):** Extracted `err.details.unavailable_variant_ids` on `#7` Prepaid, `#9` COD, and `#10` COD OTP failures, and preserved `unavailableIds` when `ensureSessionAndSyncCart(..., preserveError = true)` re-syncs cart totals so the user's `"Remove Unavailable Items"` prompt remains visible.
2. **`OrderTrackerPage.tsx` (`spacedPin` Guard):** Added null-safe check `pinData?.delivery_pin ? ... : ''` preventing a render crash if `delivery_pin` is missing in an unexpected payload.
3. **`CounterSettlementsPage.tsx` (Variance Gate):** Locked settlement Submit button (`disabled={... || (needsNote && discrepancyNote.trim().length < 5)}`) at UI level whenever actual counted cash differs from expected cash.
4. **`CounterBoardPage.tsx` + `CounterModals.tsx` (1-Tap `409 RIDER_OFF_DUTY` Handoff):** Passed `initialOffDutyRider` when opening `RiderDispatchModal` from a 1-tap rider chip so counter staff immediately see `"Mark On-Duty & Assign Anyway"` instead of repeating the tap.
5. **Visual QA `P1` Fixes:** Deduplicated `"IST"` suffix on Store Closed banner (`CustomerMenuPage.tsx`); replaced floating Step 1 pill on `CheckoutPage.tsx` with a full-width in-flow docked Dark Espresso footer below DPDP; disabled `Execute PG`/`Manual ARN` on terminal refund statuses (`REFUND_CONFIRMED`, `SETTLED`, `COMPLETED`, `CONFIRMED`, `SUCCESS`, `MANUAL_DASHBOARD_CONFIRMED`) in `AdminRefundsPage.tsx`; upgraded `HandoverModal` `LanguageToggle` to `size="touch"` (`min-h-[44px]`).
6. **Visual QA `P2` Fixes:** Shortened Telugu add button to `+ జోడించు` (`copy.ts` + `whitespace-nowrap` in `CustomerMenuPage.tsx`); eliminated `390px` `"BANGARU VAKILI"` / `"· RIDER"` wrap in Customer & Delivery headers; removed raw snake_case/enum/endpoint copy (`verbal_kitchen_stop_confirmed` in `CounterModals.tsx`, duplicate `1h` override button & `OPEN (OPEN)` in `AdminDashboardPage.tsx` / `AdminShell.tsx`); spaced `AdminZonesPage.tsx` Nalgonda landmark labels; suppressed `SseStatusBanner` during `< 3s` transient `reconnecting` states (`StatePrimitives.tsx`).
7. **Backend-Integration `DELETE` & Admin CSV Refresh Fixes (`1bd8135`, `src/api/client.ts`, `src/portals/admin/AdminReportsPage.tsx`):** Updated `apiClient.delete` to send `body: options?.body ?? {}` so Fastify CSRF/JSON body validation succeeds on `#20`, `#53`, `#56`, `#59`, `#62`, `#79`; updated `AdminReportsPage.tsx` GST CSV export `401` retry from stale `/auth/refresh` (empty body) to `POST /api/auth/staff/refresh` with `Content-Type: application/json` and `'{}'`.
8. **Admin Customers `A-8` / `A-26` Contract Alignment (`src/portals/admin/AdminCustomersPage.tsx`, `src/api/types.ts`):** Migrated customer lookup to `POST /api/admin/customers/lookup` (`{ phone } | { display_code }` normalized uppercase `NLG-...`, clean `customer: null` empty state, full `phone_masked`/`delivered_orders_count`/`open_orders`/`is_blocked`/`created_at`/`last_order_at` card), replaced `BLOCK_COD` post with `PATCH /api/admin/customers/:id` (`{ is_blocked, reason }`), and added active `open_orders > 0` erasure hint for `#76`.

---

## 4. Verified Metrics (`npm run verify` + Chromium Visual QA)

- **`npm run typecheck`:** `0` TypeScript errors (`tsc --noEmit`).
- **`npm run test` (`vitest run`):** **9 / 9 test files passed, 31 / 31 tests passed** in `jsdom` (with mocked `apiClient`, mocked `EventSource`, stubbed SDK/Turnstile loaders, simulated SW `CacheStorage`, and `fake-indexeddb`):
  - `sseResilience.test.ts`: `2/2`
  - `pwa.test.ts`: `2/2`
  - `kdsPortal.test.tsx`: `1/1`
  - `transportAndAuth.test.tsx`: `5/5`
  - `deliveryPortal.test.tsx`: `2/2`
  - `customerPostOrder.test.tsx`: `4/4`
  - `counterPortal.test.tsx`: `2/2`
  - `customerCheckout.test.tsx`: `3/3`
  - `adminPortal.test.tsx`: `10/10`
- **`npm run build` + `npm run verify:bundle`:**
  - Customer `/` initial load (`index-BrpP1qAj.js` + `index-BwY9Se3a.js` + `FssaiIcon-BRoV7xjR.js` + `index-DeAlWetF.css`): **334.03 KiB raw | 97.79 KiB gzipped** (limit `115.00 KiB`) | **84.25 KiB Brotli** (limit `95.00 KiB`).
  - Isolation & PWA integrity checks: `Dexie` and SVG QR encoder isolated to `delivery-Du8xWB2G.js`; zero `ZodError`; zero external CDN URLs; referrer meta present; zero localhost API URLs in built JS; all PWA shell files (`sw.js`, `manifest.webmanifest`, `favicon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) verified non-empty with `/api/` and non-`GET` guards in `dist/sw.js`.
- **Automated Chromium QA (`node scripts/visual-qa.mjs` against `vite preview` on `dist/` + mocked `/api/*`):** Executed across 33 viewports/states (`390×844` mobile & `1366×768` desktop) — `0` `pageerror`, `0` `console.error`, `0` failed assets, `0` horizontal overflow, KDS zero-PII verified, and verified touch targets (`44px`/`48px` Customer, `56px` Delivery actions/keypad + `44px` modal switcher, `64px` KDS buttons, `72px` KDS Cancel Ack).

---

## 5. Remaining Pre-Launch Checklist

1. **Production Cashfree KYC Env Configuration (`src/portals/customer/LegalPages.tsx`):**
   - Code wiring is complete (`73d973f`: `VITE_MERCHANT_LEGAL_NAME`, `VITE_MERCHANT_ADDRESS`, `VITE_MERCHANT_FSSAI`, `VITE_MERCHANT_GSTIN`, `VITE_SUPPORT_PHONE`, `VITE_SUPPORT_EMAIL`, `VITE_GRIEVANCE_OFFICER_NAME` with safe non-sensitive fallbacks); verify production build CI/host env values and confirm `VITE_MERCHANT_GSTIN` registration status before live Cashfree review.
2. **Backend Slice `2.14`–`2.16` & `BD-08` Provisional Route Sync (`wtfear/BVR`):**
   - Admin routes flagged `PENDING` in `docs/backend-ref/ROUTE_MANIFEST.md` (`A-1` `/admin/store/schedules`, `A-2` `/admin/store/date-overrides`, `A-3` `/admin/store/overrides`, `A-4` `/admin/device-tokens`, `A-7` `/refunds`, `A-8` `/admin/customers`) plus Slice `2.14`–`2.16` endpoints currently degrade gracefully via `PendingEndpointNotice` (`404`/`501`) and must be verified against live backend handlers once merged.
3. **Live End-to-End Integration Smoke Test (`wtfear/BVR`):**
   - Run full E2E checks against a live Fastify + PostgreSQL instance: real Cashfree sandbox/production checkout + return verification (`#12`), real Cloudflare Turnstile key (`VITE_TURNSTILE_SITE_KEY`), `VITE_CASHFREE_MODE=production`, WhatsApp OTP & `131042` alert simulation (`A-24`/`A-25`), real SSE reconnect (`Last-Event-ID`), ST-13 thermal print-agent WebSocket flow, and real-device Service Worker offline reload for Delivery PWA (`/delivery`).
