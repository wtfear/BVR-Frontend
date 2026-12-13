# CLAUDE.md — Bangaru Vakili Frontend (`BVR-frontend`)

Operating manual for AI agents and engineers working on the standalone React/Vite frontend for **Bangaru Vakili — Nagaraju Restaurant Direct-Delivery System (Nalgonda)**. The Fastify/PostgreSQL backend lives in a separate repo (`wtfear/BVR`) and is never edited here.

---

## 1. Authority Order (Highest -> Lowest)

1. **`docs/backend-ref/*`** — Frozen API routes, schemas, SSE contracts, NFR/DPDP compliance, and KYC copy (`ROUTE_MANIFEST.md`, `04_API_CONTRACTS.md`, `02_NFR_COMPLIANCE.md`, `07_LAUNCH_OPS_LEGAL_SOPS.md`, `contracts/*.ts`).
2. **`docs/DECISIONS.md`** — Locked architectural and UI engineering decisions (`FD-01`–`FD-10`).
3. **`docs/FRONTEND_CONTEXT.md`** — Directory layout, routes, design tokens, transport rules, and tooling.
4. **`docs/design/*`** — Hybrid design spec (`08_STITCH_UI_PROMPTS.md`), legacy design baseline (`03_UI_UX_DESIGN_SYSTEM.md`), and Stitch HTML prototypes (`stitch-prototypes/*.zip`).

> When `03_UI_UX_DESIGN_SYSTEM.md` conflicts with `08_STITCH_UI_PROMPTS.md` or `docs/DECISIONS.md` (`FD-01`), the Royal Editorial Express hybrid palette and `FD-xx` rulings win.

---

## 2. Mandatory Operating Rules

1. **Read First:** Read `CLAUDE.md` and `docs/SESSION_STATE.md` before planning or editing any code.
2. **Scoped Reading:** Use the **Task -> Minimal Files Router** below instead of scanning the entire repo.
3. **Verify Before Every Commit:** Always run `npm run verify` (`tsc --noEmit` + `vitest run` + `vite build` + `verify:bundle`) and confirm exit code `0`.
4. **Visual QA After UI Changes:** Run `node scripts/visual-qa.mjs` after changing layouts, styles, copy, or portal views (`qa-screenshots/` stays gitignored).
5. **Log Every Milestone:** Update `docs/SESSION_STATE.md` and `docs/DECISIONS.md` (and `docs/BUILD_AND_AUDIT_LOG.md` for phase/fix milestones) on every milestone commit.
6. **Zero Secret / PII Commits:** NEVER commit `.env.local`, real merchant phone numbers, email, FSSAI, GSTIN, street address, proprietor name, or local/attached regulatory documents. Keep merchant KYC values strictly in gitignored `.env.local` (or CI build env).

---

## 3. Hard Invariants (Never Break)

- **Bundle Budget (`BD-28`):** Customer `/` initial JS + CSS load must stay `<= 115.00 KiB` gzipped and `<= 95.00 KiB` Brotli (enforced by `scripts/verify-bundle.mjs`).
- **Zero Runtime Zod:** `src/api/types.ts` contains pure TypeScript `interface`/`type` definitions only; zero `zod` in `package.json` or built chunks.
- **Strict Lazy Isolation:** `dexie` and the pure-TS SVG QR encoder (`src/portals/delivery/qrSvg.tsx`) must never load outside the lazy `delivery-*` chunk (`src/App.tsx`). Keep `admin-*` free of heavy map SDKs.
- **No External Font/CSS CDNs:** Zero `fonts.googleapis.com`, `fonts.gstatic.com`, or `cdn.tailwindcss.com` links. Tailwind CSS v4 is compiled locally via `@tailwindcss/vite`.
- **Kitchen KDS Zero-PII (`G2` / `BD-R23`):** Never render customer names, phone numbers, addresses, or `₹` prices anywhere in `/kds`; preserve `note_withheld` redaction.
- **Transport, Auth & Idempotency (`src/api/client.ts`):**
  - Relative `/api/...` paths only (never hardcode `http://127.0.0.1` or `http://localhost` in `src/`).
  - Always send `credentials: 'include'` (never store auth tokens, OTPs, PINs, or `status_token` values in Web Storage).
  - Customer endpoints always pass `staffAuth: false` so `401` never triggers `POST /api/auth/staff/refresh` or staff redirects.
  - Staff requests use single-flight `401` refresh before calling `unauthorizedHandler`.
  - Class A/B mutations pass `idempotent: true` (UUIDv4 `Idempotency-Key`), paired with synchronous `useRef` submit mutexes and attempt-scoped key reuse on transient retries.

---

## 4. Task -> Minimal Files Router

| Task Area | Minimal Files to Open First |
|---|---|
| **Customer Menu & Checkout** | `src/portals/customer/CustomerMenuPage.tsx`, `PortionSheet.tsx`, `CheckoutPage.tsx`, `CustomerCartContext.tsx`, `MyOrdersDrawer.tsx`, `TurnstileWidget.tsx`, `sdk.ts`, `copy.ts`, `format.ts`, `index.tsx` |
| **Order Tracker & Doorstep UPI** | `src/portals/customer/OrderTrackerPage.tsx`, `OrderReturnPage.tsx`, `DoorstepPayPage.tsx`, `TurnstileWidget.tsx`, `sdk.ts`, `format.ts` |
| **Staff Auth & Device Pairing** | `src/portals/auth/index.tsx`, `src/api/staffSession.ts`, `src/App.tsx` |
| **Counter ST-13 Portal** | `src/portals/counter/index.tsx`, `CounterShell.tsx`, `CounterContext.tsx`, `CounterBoardPage.tsx`, `CounterModals.tsx`, `CounterSettlementsPage.tsx`, `CounterMenuPage.tsx`, `CounterHistoryPage.tsx`, `QuickOosDrawer.tsx`, `counterFormat.ts` |
| **Delivery Boy PWA & Offline Queue** | `src/portals/delivery/index.tsx`, `db.ts`, `qrSvg.tsx`, `DeliveryBagCard.tsx`, `HandoverModal.tsx`, `DeliveryOfflineQueueBanner.tsx`, `DeliveryHistoryPage.tsx`, `deliveryI18n.ts` |
| **Kitchen KDS (Phase 2)** | `src/portals/kds/index.tsx`, `KdsTicketCard.tsx`, `KdsCancelOverlay.tsx`, `KdsActionModal.tsx`, `KitchenOosDrawer.tsx`, `kdsAudio.ts`, `kdsI18n.ts` |
| **Admin Console** | `src/portals/admin/index.tsx`, `AdminShell.tsx`, `AdminContext.tsx`, `AdminUi.tsx`, `adminUtils.ts`, `AdminDashboardPage.tsx`, `AdminMenuPage.tsx`, `AdminZonesPage.tsx`, `AdminStaffDevicesPage.tsx`, `AdminRefundsPage.tsx`, `AdminCustomersPage.tsx`, `AdminReportsPage.tsx`, `AdminRatingsPage.tsx`, `AdminHealthSecurityPage.tsx` |
| **API, SSE & Shared UI / i18n** | `src/api/client.ts`, `src/api/sse.ts`, `src/api/types.ts`, `src/api/staffSession.ts`, `src/i18n/I18nProvider.tsx`, `src/components/ui/StatePrimitives.tsx`, `FssaiIcon.tsx`, `Icons.tsx`, `src/styles/theme.css`, `src/App.tsx` |
| **PWA & Service Worker** | `public/sw.js`, `public/manifest.webmanifest`, `public/favicon.svg`, `public/icons/*`, `src/main.tsx`, `index.html` |
| **Legal Pages & Public Env** | `src/portals/customer/LegalPages.tsx`, `src/vite-env.d.ts`, `.env.example`, `vite.config.ts` *(plus local gitignored `.env.local`)* |
| **Tests & QA Automation** | `vitest.config.ts`, `src/__tests__/setup.ts`, `src/__tests__/*.test.{ts,tsx}`, `scripts/verify-bundle.mjs`, `scripts/visual-qa.mjs` |

---

## 5. Standard Commands

- `npm run dev` — Vite dev server (`http://localhost:5173`, proxies `/api` to `VITE_API_PROXY_TARGET || http://127.0.0.1:3000`).
- `npm run verify` — Full gate (`tsc --noEmit` -> `vitest run` -> `vite build` -> `node scripts/verify-bundle.mjs`).
- `node scripts/visual-qa.mjs` — Headless Chromium QA across 33 screens/states (`qa-screenshots/`, gitignored).
