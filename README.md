# Bangaru Vakili — Direct-Delivery Frontend (`BVR-frontend`)

Standalone React 19 + TypeScript + Vite + Tailwind v4 SPA for **Nagaraju Restaurant (Nalgonda)** (`wtfear/BVR` backend on `http://127.0.0.1:3000` via `/api` proxy).

## Commands
- `npm run dev` — Start Vite dev server on `:5173` (proxies `/api` preserving `Origin`)
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run build` — Production build into `dist/`

## Directory Map
- `src/api/` — Relative `/api` fetch client, `EventSource` SSE client, staff session hook, Zod-free TypeScript DTOs
- `src/portals/` — Lazy-loaded portals (`customer`, `auth`, `counter`, `delivery`, `admin`, `kds`)
- `src/components/` & `src/i18n/` & `src/styles/` — Shared UI/FSSAI primitives, `EN | తెలుగు` i18n, Royal Editorial theme
- `docs/backend-ref/` — Copied backend route manifest, API contracts, NFRs, and TypeScript schemas
- `docs/design/` — UI/UX design tokens, Stitch prompts, and HTML prototype archives
