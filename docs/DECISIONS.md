# Architecture & Engineering Decisions (`BVR-frontend`)

Numbered frontend rulings (`FD-01`–`FD-10`). Authority sits directly below `docs/backend-ref/*` and above general design drafts. Add a new entry whenever a cross-portal constraint, security invariant, or build trade-off changes.

---

### `FD-01`: Royal Editorial Express Hybrid Palette & Typography
- **Decision:** Adopt the "Royal Editorial Express" palette (`#302314` Dark Espresso, `#FBF4E9` Royal Ivory, `#EFE8D6` Warm Ivory, `#643100` Burnt Brown CTA, `#C49C57` Antique Gold, `#F4D484` Champagne Gold, `#16823B` Veg Green, `#BF3E0A` Non-Veg Red, `#CA6302` COD Orange) from `docs/design/08_STITCH_UI_PROMPTS.md`, overriding the older Slate/Terracotta draft in `docs/design/03_UI_UX_DESIGN_SYSTEM.md`. Use `Playfair Display` + system/Android `"Noto Sans Telugu"` stacks with `.tabular-nums` and `min-h-screen` (replacing `min-h-[1024px]` for `1366×768` displays).
- **Affected Files:** `src/styles/theme.css`, `index.html`, `src/portals/**`.

### `FD-02`: Zero Runtime `zod` & Strict `BD-28` Chunk Isolation
- **Decision:** Keep zero runtime `zod` in the frontend bundle; represent backend DTOs strictly as TypeScript `interface`/`type` definitions in `src/api/types.ts`. Isolate all portals behind `React.lazy()` in `src/App.tsx` so `dexie` loads only in `delivery-*` and Customer `/` initial load remains `<= 115.00 KiB` gzipped / `<= 95.00 KiB` Brotli.
- **Affected Files:** `package.json`, `src/App.tsx`, `src/api/types.ts`, `src/portals/delivery/db.ts`, `scripts/verify-bundle.mjs`.

### `FD-03`: Pure-TS SVG QR Encoder & Pure SVG Radius Zone Map
- **Decision:** Avoid adding third-party QR or mapping SDKs (`qrcode`, `leaflet`, `leaflet-geoman`). Encode `/pay/doorstep?aid=...` links directly via a minimal ISO-18004 pure-TS SVG QR generator inside `src/portals/delivery/qrSvg.tsx`, and render Nalgonda delivery zone circles (`zone_type: 'RADIUS'`, `100–25,000 m`) with an inline SVG radius editor.
- **Affected Files:** `src/portals/delivery/qrSvg.tsx`, `src/portals/delivery/HandoverModal.tsx`, `src/portals/admin/AdminZonesPage.tsx`, `scripts/verify-bundle.mjs`.

### `FD-04`: Single-Flight Staff Refresh, Attempt-Scoped `Idempotency-Key` & Submit Mutexes
- **Decision:** Route all HTTP calls through `apiClient` with relative `/api/...` URLs and `credentials: 'include'`. Deduplicate concurrent staff `401` refreshes via single-flight `POST /api/auth/staff/refresh`, require `staffAuth: false` on all customer calls so customer `401`s never redirect to staff login, and pair synchronous `useRef(false)` double-submit locks with attempt-scoped UUIDv4 `Idempotency-Key` helpers reused across transient retries.
- **Affected Files:** `src/api/client.ts`, `src/api/staffSession.ts`, `src/portals/customer/format.ts`, `src/portals/customer/CheckoutPage.tsx`, `src/portals/customer/OrderReturnPage.tsx`, `src/portals/counter/**`, `src/portals/delivery/**`, `src/portals/kds/**`, `src/portals/admin/**`.

### `FD-05`: SSE Comment Keepalive Handling & `< 3s` Reconnect Banner Suppression
- **Decision:** Backend `sseHub.ts` emits SSE comment frames (`: heartbeat <epoch>`), which browsers do not dispatch to `addEventListener`. Track connection liveness via `onerror`, `readyState !== EventSource.OPEN`, and `window` `online`/`offline` events (`>10s` stale, `>25s` offline) rather than a named `HEARTBEAT` idle timer, and suppress `SseStatusBanner` during transient `< 3s` reconnects to prevent flicker.
- **Affected Files:** `src/api/sse.ts`, `src/components/ui/StatePrimitives.tsx`, `src/__tests__/sseResilience.test.ts`.

### `FD-06`: Network-First PWA Service Worker (`bvr-shell-v1`) With Hard Security Bypasses
- **Decision:** Register `public/sw.js` strictly in production builds (`import.meta.env.PROD`). Enforce hard bypass (no `event.respondWith`) for non-`GET`, cross-origin requests (Cashfree/Turnstile), and all `/api/*` routes (including `/api/sse/stream`). Never cache HTML snapshots from `/order*` or `/pay*` token URLs; fall back only to cached `/index.html` offline so Delivery PWA (`/delivery`) boots reliably in dead zones.
- **Affected Files:** `public/sw.js`, `public/manifest.webmanifest`, `src/main.tsx`, `scripts/verify-bundle.mjs`, `src/__tests__/pwa.test.ts`.

### `FD-07`: Responsive Mobile Navbar Wordmark (`BVR` `< 640px`, `BANGARU VAKILI` `>= 640px`)
- **Decision:** Render a compact `BVR` brand wordmark on `< sm` mobile viewports and full `BANGARU VAKILI` on `>= sm` inside `BrandWordmark` (adopted across Customer, Delivery, and Auth headers) so `390×844` chrome stays on one crisp line alongside `Store Open` and `EN | తెలుగు` controls.
- **Affected Files:** `src/i18n/I18nProvider.tsx`, `src/portals/customer/CustomerMenuPage.tsx`, `CheckoutPage.tsx`, `OrderTrackerPage.tsx`, `DoorstepPayPage.tsx`, `LegalPages.tsx`, `src/portals/delivery/index.tsx`, `src/portals/auth/index.tsx`.

### `FD-08`: Debounced Cart-Sync Race Guard in `CheckoutPage.tsx`
- **Decision:** Track dirty cart edits with `cartDirtyRef` and a `250ms` debounce timer (`cartSyncTimerRef`) before invoking `#5 PATCH /api/checkout/sessions/:sid/cart`, canceling pending timers and flushing a fresh sync immediately on Step 1 submission so server totals and quantity mutations never race or apply stale responses.
- **Affected Files:** `src/portals/customer/CheckoutPage.tsx`.

### `FD-09`: Env-Wired Cashfree KYC Legal Fields via `.env.local`
- **Decision:** Read legal/merchant fields (`VITE_MERCHANT_LEGAL_NAME`, `VITE_MERCHANT_ADDRESS`, `VITE_MERCHANT_FSSAI`, `VITE_MERCHANT_GSTIN`, `VITE_SUPPORT_PHONE`, `VITE_SUPPORT_EMAIL`, `VITE_GRIEVANCE_OFFICER_NAME`) from `import.meta.env` via `readEnv()` with non-sensitive fallbacks in `LegalPages.tsx`. Keep `.env.example` empty and store real business KYC details strictly in gitignored `.env.local` (or CI build env).
- **Affected Files:** `src/portals/customer/LegalPages.tsx`, `src/vite-env.d.ts`, `.env.example` *(plus local `.env.local`)*.

### `FD-10`: Playwright 33-Screen Visual QA & KDS Zero-PII Gate (`scripts/visual-qa.mjs`)
- **Decision:** Maintain `scripts/visual-qa.mjs` as a zero-runtime-impact Playwright runner against production `dist/` (`vite preview`) + intercepted `/api/*` mocks covering 33 screens/states (`390×844` and `1366×768`), verifying runtime error silence, overflow `<= innerWidth`, Royal Editorial canvas/chrome colors, portal touch-target minimums (`44px`/`56px`/`64px`/`72px`), and Kitchen KDS zero-PII/zero-price invariants.
- **Affected Files:** `scripts/visual-qa.mjs`, `package.json`, `.gitignore`.
