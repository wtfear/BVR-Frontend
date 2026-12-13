# Bangaru Vakili Frontend — Architecture & Context Reference

Standalone frontend application for **Bangaru Vakili — Nagaraju Restaurant Direct-Delivery System (Nalgonda)**.
The Fastify/PostgreSQL backend lives in a separate repository (`wtfear/BVR`). This repository contains zero backend source code, zero runtime secrets, and zero runtime schema validators.

---

## 1. Tech Stack & Architecture Overview

- **Framework:** React 19 + TypeScript (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`)
- **Build & Styling:** Vite 6 (`target: 'es2022'`, `sourcemap: false`) + Tailwind CSS v4 (`@tailwindcss/vite`, compiled locally)
- **Routing & Code Splitting:** `wouter` (`<Switch>`, `<Route>`) isolating all 6 portal modules behind `React.lazy()` + `<Suspense>` in `src/App.tsx`
- **Offline Storage (Delivery Only):** `dexie` (`^4.0.10`), dynamically isolated inside the lazy `delivery` chunk
- **Runtime Dependencies (`package.json`):** `react`, `react-dom`, `wouter`, `dexie` (strictly zero `zod`, zero `react-router`, zero `leaflet-geoman`, zero runtime external icon/font libraries)

---

## 2. Directory & Route Map

### Repository Layout

```text
BVR-frontend/
├── index.html                        # CSP-clean shell + referrer meta + manifest/icon links
├── package.json                      # Dev/verify scripts + 4 runtime dependencies
├── tsconfig.json                     # Strict TypeScript config (includes src + vite.config.ts)
├── vite.config.ts                    # /api -> VITE_API_PROXY_TARGET (changeOrigin: false, ws: false)
├── vitest.config.ts                  # jsdom test config + src/__tests__/setup.ts
├── .env.example                      # Public VITE_* template (no secrets)
├── public/
│   ├── sw.js                         # Network-first PWA service worker (bvr-shell-v1)
│   ├── manifest.webmanifest          # PWA manifest (portrait-primary standalone)
│   ├── favicon.svg                   # Dark Espresso + Antique Gold BV monogram
│   └── icons/                        # icon-192.png, icon-512.png, apple-touch-icon.png
├── scripts/
│   ├── verify-bundle.mjs             # Automated bundle budget, chunk isolation, security & PWA gate
│   └── visual-qa.mjs                 # Playwright live-browser Chromium visual & layout QA runner (33 screens)
├── docs/
│   ├── FRONTEND_CONTEXT.md           # This reference
│   ├── BUILD_AND_AUDIT_LOG.md        # Phase F0-F7 log, AUD fixes, verify metrics, launch checklist
│   ├── backend-ref/                  # Read-only backend contracts (ROUTE_MANIFEST, 02_NFR, 04_API, contracts/)
│   └── design/                       # Design system, Stitch UI prompts, stitch-prototypes/*.zip
└── src/
    ├── App.tsx                       # Lazy portal router + 401 handler wiring + 404 fallback
    ├── main.tsx                      # React 19 root mount + prod-only /sw.js registration
    ├── vite-env.d.ts                 # ImportMetaEnv typings (VITE_API_BASE_URL, CASHFREE, TURNSTILE)
    ├── styles/theme.css              # Royal Editorial Express @theme tokens + utility classes
    ├── i18n/I18nProvider.tsx         # EN | తెలుగు context persisted in localStorage ('bvr_lang')
    ├── components/ui/                # FssaiIcon, Icons (1.75px stroke), StatePrimitives (7-state UI)
    ├── api/
    │   ├── types.ts                  # Pure TypeScript DTOs mirroring backend contracts (zero zod)
    │   ├── client.ts                 # Fetch wrapper, single-flight 401 refresh, Idempotency-Key
    │   ├── sse.ts                    # EventSource wrapper + >10s stale / >25s offline watchdog
    │   └── staffSession.ts           # Role guard hook (useStaffSession) + pin_change_required gate
    ├── portals/
    │   ├── customer/                 # CustomerMenuPage, PortionSheet, CheckoutPage, OrderReturnPage,
    │   │                             # OrderTrackerPage, DoorstepPayPage, MyOrdersDrawer, LegalPages,
    │   │                             # CustomerCartContext, TurnstileWidget, sdk.ts, copy.ts, format.ts
    │   ├── auth/                     # index.tsx (/pair, /staff/login, /staff/change-pin)
    │   ├── counter/                  # CounterShell, CounterContext, CounterBoardPage, CounterModals,
    │   │                             # CounterSettlementsPage, CounterMenuPage, CounterHistoryPage,
    │   │                             # QuickOosDrawer, counterFormat.ts
    │   ├── delivery/                 # db.ts (Dexie), qrSvg.tsx, DeliveryBagCard, HandoverModal,
    │   │                             # DeliveryOfflineQueueBanner, DeliveryHistoryPage, deliveryI18n.ts
    │   ├── kds/                      # KdsTicketCard, KdsCancelOverlay, KdsActionModal,
    │   │                             # KitchenOosDrawer, kdsAudio.ts, kdsI18n.ts
    │   └── admin/                    # AdminShell, AdminContext, AdminUi, adminUtils, 9 feature pages
    └── __tests__/                    # setup.ts + 9 Vitest test files (Sectors 1-8 + PWA)
```

### Portal Route Map (`src/App.tsx`)

| Portal | Viewport Target | Routes | Auth Guard / Role |
|---|---|---|---|
| **Customer** | `390×844` Mobile | `/`, `/checkout`, `/order/return`, `/order/:id`, `/pay/doorstep`, `/about`, `/contact`, `/privacy-policy`, `/terms`, `/refund-policy` | Public (`?t=<status_token>`, `ngr_cust_sess`, `ngr_order_sess`) |
| **Auth & Pairing** | Mobile / Desktop | `/pair`, `/staff/login`, `/staff/change-pin` | Public / Staff JWT (`pin_change_required`) |
| **Counter ST-13** | `1366×768` Desktop | `/counter`, `/counter/settlements`, `/counter/menu`, `/counter/history` | `COUNTER` (or `ADMIN`; 401 -> `/pair`) |
| **Delivery PWA** | `390×844` Mobile | `/delivery`, `/delivery/history` | `DELIVERY_BOY` (401 -> `/staff/login`) |
| **Kitchen KDS** | `1366×768` Kiosk | `/kds` | `KOT`, `ADMIN` (401 -> `/pair`) |
| **Admin Console** | `1366×768` Desktop | `/admin`, `/admin/menu`, `/admin/zones`, `/admin/staff`, `/admin/refunds`, `/admin/customers`, `/admin/reports`, `/admin/ratings`, `/admin/health` | `ADMIN` (401 -> `/staff/login`) |
| **Fallback** | Any | Unmatched routes | `<NotFoundPage />` (`404`) |

---

## 3. Locked `BD-28` Bundle & Isolation Rules

Automated build enforcement lives in `scripts/verify-bundle.mjs` and fails builds on any violation:
1. **Customer `/` Initial Load Budget:** Static JS closure for entry + Customer chunk + initial CSS must stay `<= 115.00 KiB` gzipped and `<= 95.00 KiB` Brotli.
2. **Strict Chunk Isolation:**
   - `dexie` (`bvr_delivery_pwa` / `offlineHandovers`) and the pure-TS SVG QR encoder (`src/portals/delivery/qrSvg.tsx`) must exist **only** inside `dist/assets/delivery-*.js`.
   - Zero `ZodError` / runtime Zod anywhere in `dist/assets/*.js`.
   - Third-party Cashfree SDK (`https://sdk.cashfree.com/js/v3/cashfree.js`) and Cloudflare Turnstile (`https://challenges.cloudflare.com/turnstile/v0/api.js`) are lazy-injected only on interactive demand in `src/portals/customer/sdk.ts`.
3. **Zero External Font/CSS CDNs & Zero Hardcoded Dev Hosts:**
   - No `fonts.googleapis.com`, `fonts.gstatic.com`, or `cdn.tailwindcss.com` in `dist/index.html` or CSS.
   - No hardcoded `http://127.0.0.1` or `http://localhost` API URLs inside `dist/assets/*.js`.
4. **Browser Hardening & PWA Integrity:**
   - `<meta name="referrer" content="strict-origin-when-cross-origin" />` required on `dist/index.html` to limit `?t=<status_token>` referrer leakage.
   - `dist/sw.js`, `dist/manifest.webmanifest`, `dist/favicon.svg`, `dist/icons/icon-192.png`, `dist/icons/icon-512.png`, and `dist/icons/apple-touch-icon.png` must be present and non-empty, with `/api/` and non-`GET` bypass guards in `dist/sw.js`.

---

## 4. Royal Editorial Express Tokens & Typography (`src/styles/theme.css`)

| Role | Token | Value | Notes |
|---|---|---|---|
| Structural Chrome / Body Ink | `--color-dark-espresso` | `#302314` | Header, Admin sidebar, primary dark text |
| Primary Canvas | `--color-royal-ivory` | `#FBF4E9` | Customer, Auth, Delivery, Admin canvas |
| Operational Board Canvas | `--color-warm-ivory` | `#EFE8D6` | Counter ST-13 & Kitchen KDS board canvas |
| Elevated Card Surface | `--color-crisp-white` | `#FFFFFF` | Cards, forms, modals (`--shadow-warm`) |
| Primary CTA Fill | `--color-burnt-brown` | `#643100` | Primary actions (hover `#4E2600`) |
| Borders & Dark Gold Accent | `--color-antique-gold` | `#C49C57` | Structural borders (`1px`) |
| On-Dark Gold Wordmark | `--color-champagne-gold` | `#F4D484` | Wordmark, active accents on `#302314` |
| Veg / Prepaid / Printer OK | `--color-veg-green` / `--color-prepaid-green` | `#16823B` / `#0F5127` | FSSAI Veg + Prepaid Paid Banner (`#0F5127`) |
| Non-Veg / Alert / Cancel | `--color-non-veg-red` | `#BF3E0A` | FSSAI Non-Veg + alerts + KDS cancel overlay |
| COD Collect Strip | `--color-cod-orange` / `--color-cod-fill` | `#CA6302` / `#FFF3E0` | Paired with `.cod-hatch` diagonal pattern |

- **Typography:** `--font-brand` serif (`Playfair Display`, Georgia/Times fallback) for headings/wordmarks; `--font-sans` (`system-ui`, `-apple-system`, `"Noto Sans Telugu"`, `Segoe UI`, `Roboto`) for body UI.
- **Formatting & Utility Rules:** `.tabular-nums` on all prices (`₹`), order codes (`NLG-...`), timers, and PINs; `.telugu-leading` (`line-height: 1.5`) on Telugu labels (`I18nProvider` persists `'en' | 'te'` in `localStorage` under `bvr_lang` and sets `<html lang>`).
- **UI Ergonomics:** Customer has zero fixed bottom tab navigation (`ADD +` / CTAs `>= 44px`, inline 3-chip portions, bottom sheet only for 4+ variants); Delivery primary actions & keypad `>= 56px` (header `LanguageToggle` `>= 44px` inside `HandoverModal`); KDS ticket buttons `>= 64px` with `16px` (`gap-4`) spacing and Cancel Ack CTA `>= 72px`.

---

## 5. Backend API, SSE, Cookie, CSRF & Idempotency Contract

### Transport & Security (`src/api/client.ts`)
- **Relative Paths Only:** All API requests target `${API_BASE}${path}` where `API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')`. In local development, `vite.config.ts` proxies `/api` to `VITE_API_PROXY_TARGET || 'http://127.0.0.1:3000'` with `changeOrigin: false` (preserving `Origin` for Fastify CSRF checks) and `ws: false`.
- **Cookie-Only Session Transport:** Every `fetch` passes `credentials: 'include'` (`ngr_cust_sess`, `ngr_order_sess`, `ngr_staff_at`, `ngr_staff_rt`). Auth tokens, OTPs, Delivery PINs, and `status_token` values are never stored in `localStorage` or `sessionStorage`.
- **Single-Flight `401` Staff Refresh & Customer Isolation:** Concurrent `401` responses on staff requests deduplicate onto a single `POST /api/auth/staff/refresh` (`singleFlightRefresh`) and retry once, invoking `unauthorizedHandler` only if refresh fails. Customer endpoints explicitly pass `staffAuth: false`, guaranteeing customer `401` responses never trigger staff refresh or staff redirects.
- **Content-Type & File Upload:** JSON mutations automatically set `Content-Type: application/json`; `apiClient.upload()` deletes `Content-Type` so `FormData` sets multipart boundaries cleanly (`#63`).
- **Class A/B Idempotency:** Passing `idempotent: true` attaches `Idempotency-Key: <UUIDv4>`. Mutating callers hold a synchronous `useRef(false)` double-submit mutex and attempt-scoped `idempotencyKey` ref (`getOrCreateScopedKey`), reusing the same UUIDv4 across transient `502`/`503`/`504`, `GATEWAY_TIMEOUT_RETRY`, and `IDEMPOTENCY_IN_PROGRESS` retries.
- **Structured Error Envelope:** Non-2xx responses throw `ApiClientError(status, code, message, details, retryable, requestId, retryAfterSec)`.

### Live SSE & 7-State Resilience (`src/api/sse.ts`)
- Opens `new EventSource('/api/sse/stream?channel=<counter|kot|delivery|admin>', { withCredentials: true })` (browser automatically replays `Last-Event-ID`).
- Types all 13 contract events (`ORDER_EVENT`, `MENU_UPDATED`, `STORE_STATUS_UPDATED`, `RIDER_DUTY_UPDATED`, `RIDER_DEACTIVATED_WITH_BAGS`, `WA_BILLING_BLOCKED`, `PRINTER_HEALTH`, `KOT_PRINT_ALERT`, `HEARTBEAT`, `FULL_RESYNC`, `SERVER_RESTART`, `PAYMENT_ALERT`, `STAFF_ALERT`).
- Watchdog promotes disconnect states (`connected` -> `reconnecting` -> `stale` >`10s` -> `offline` >`25s` or `!navigator.onLine`) driven by `onerror`, `readyState !== EventSource.OPEN`, and `window` `online`/`offline` events (so idle periods between server SSE `: heartbeat` comments stay `connected`).

### PWA Service Worker (`public/sw.js`, `src/main.tsx`)
- Registered strictly on production builds (`import.meta.env.PROD && 'serviceWorker' in navigator`) without auto-reloading active sessions.
- Hard-bypasses non-`GET`, cross-origin requests, and `/api/*`; serves Network-First for HTML navigations (updating `/index.html` while omitting `/order/*` and `/pay/*` token URLs) and same-origin static assets (`/assets/*`, `/icons/*`, `/manifest.webmanifest`, `/favicon.svg`).

### Public Env Vars (`.env.example`)
- `VITE_API_BASE_URL=/api`
- `VITE_CASHFREE_MODE=sandbox` (`production` for launch)
- `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA` (replace with live site key for launch)

---

## 6. Local Dev & Verification Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite dev server on port `5173` proxying `/api` |
| `npm run typecheck` | Run strict `tsc --noEmit` |
| `npm run test` | Run Vitest suite (`vitest run`) across all 9 test files |
| `npm run build` | Build production assets into `dist/` |
| `npm run verify:bundle` | Enforce `BD-28` budget, chunk isolation, security & PWA gate against `dist/` |
| `npm run verify` | Full CI gate: `typecheck` -> `test` -> `build` -> `verify:bundle` |
| `node scripts/visual-qa.mjs` | Launch `vite preview` + Chromium Playwright QA across all 33 screens (`qa-screenshots/`, gitignored) |
