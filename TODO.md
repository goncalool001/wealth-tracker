# Wealth Tracker — TODO

Living checklist for the phased build. A phase is **done** only when all green checks pass
and a commit is made: `pnpm tsc --noEmit` (0 errors) · `pnpm build` · `pnpm lint` · `pnpm dev`
renders with no console errors.

## Phases

### Phase 1 — Foundation ✅ done
- [x] Scaffold Vite + React 19 + TS (strict), pnpm via corepack, `git init`
- [x] Tailwind (design tokens, dark mode via `class`), PostCSS
- [x] ESLint (flat config, no-explicit-any), Vitest + RTL
- [x] React Router (createBrowserRouter, route-level error boundary)
- [x] i18next (en-GB / pt-PT, typed keys), language selector
- [x] Theme (light/dark, persisted, no-flash inline script), Zustand UI store
- [x] TanStack Query client wired
- [x] App shell: sidebar + topbar + mobile drawer, placeholder pages
- [x] Green checks (tsc 0 · build · lint · test · dev no console errors) + commit
- [x] Verified in browser: theme toggle, routing, i18n switch, responsive drawer

### Phase 2 — Auth + data layer
- [ ] Firebase init (graceful no-config fallback), Google sign-in, `ProtectedRoute`
- [ ] Domain types in `src/types/`
- [ ] Firestore CRUD service layer (one per collection)
- [ ] `firestore.rules` + `firestore.indexes.json`, per-user isolation verified

### Phase 3 — Accounts vertical slice
- [ ] Accounts CRUD, forms + validation, list, empty/loading/error
- [ ] Total Cash / Total Invested EUR aggregation, optimistic updates

### Phase 4 — Portfolio + market data
- [ ] `MarketDataService` (Mock + Proxy), `/api/price` + `/api/asset` (Finnhub + CoinGecko)
- [ ] `usePrices` (hourly refetch, cache by symbol), transaction CRUD
- [ ] `derivePositions`, allocation donut + top-holdings bar

### Phase 5 — Goals + Monthly + Net Worth + Snapshots
- [ ] Goal CRUD + gauges + completion forecasting
- [ ] Monthly Finance CRUD + derived rates + history charts
- [ ] Derived Net Worth + on-open idempotent daily snapshots

### Phase 6 — Dashboard
- [ ] KPI cards + 3 charts from real/derived data

### Phase 7 — Import/Export + Quick Actions + PWA + polish
- [ ] SheetJS export/import (templates, preview, validation, confirm)
- [ ] FAB quick actions, PWA (manifest + service worker), design pass

### Phase 8 — Deliverables
- [ ] README (Firebase + Vercel setup, run, deploy), `.env.example`, security rules
- [ ] Seed/demo data + mock provider verified, final green checks

## Decisions / notes
- Toolchain: Node v24 + pnpm via corepack (shim in `%AppData%\npm`). Spec pinned Node 20; using installed v24.
- Market upstream behind `/api`: Finnhub (stocks/ETFs) + CoinGecko (crypto). App fully usable on mock provider with zero keys.
- Tailwind v3 chosen (mature, explicit config + `darkMode: 'class'`).

## Open questions
- _None currently._
