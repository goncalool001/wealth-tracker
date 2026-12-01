# Wealth Tracker

A modern, premium personal-finance & investment tracker — **Net Worth**, **Portfolio**,
**Financial Goals** and a **Monthly Finance** overview — built to feel like a fintech product
(Trading 212 / Trade Republic / Revolut), not a spreadsheet. Base currency **EUR**,
multi-currency-ready.

> **Runs with zero configuration.** With no `.env`, the app boots in **demo mode**: a local
> identity, a realistic seeded dataset, and a deterministic mock market-data provider. No
> Firebase project and no API keys required to explore the whole app.

---

## Features

- **Dashboard** — KPI cards (net worth, portfolio value, cash, savings rate, goal progress,
  monthly contribution) and charts (net-worth area, portfolio growth, savings-rate trend).
- **Portfolio** — transaction-based; positions, average cost, market value, P/L (€ and %) and
  allocation are all *derived* at read time. Asset-allocation donut + top-holdings bar.
- **Accounts** — Bank / Savings / Broker / Crypto / Cash, with EUR aggregation.
- **Goals** — progress gauges, status, and a completion forecast from your saving rate.
- **Monthly Finance** — income/expenses/savings with derived rates and history charts.
- **Import / Export** — SheetJS round-trip for every module: templates, validation, an import
  preview with error reporting, and explicit confirm-before-write.
- **Quick Actions** — a floating action button to add anything from anywhere.
- **Theme** (light/dark, persisted) · **i18n** (pt-PT / en-GB) · **PWA** (installable, offline).

## Tech stack

React 19 · TypeScript (strict) · Vite 6 · TanStack Query · Zustand · React Router 7 ·
TailwindCSS · i18next · Apache ECharts · Firebase Auth + Firestore · SheetJS · Vercel
serverless functions.

---

## Quick start (local, no keys)

Requires **Node ≥ 20** and **pnpm** (provision once with `corepack enable pnpm`).

```bash
pnpm install
pnpm dev        # http://localhost:5173 — sign in with "Explore the demo"
```

| Script         | What it does                              |
| -------------- | ----------------------------------------- |
| `pnpm dev`     | Start the Vite dev server                 |
| `pnpm build`   | Typecheck (`tsc --noEmit`) + production build |
| `pnpm preview` | Serve the production build locally        |
| `pnpm lint`    | ESLint                                    |
| `pnpm test`    | Vitest (smoke tests)                      |

---

## Going live

You provide the Firebase project + Vercel project; everything else is in this repo
(`firestore.rules`, `firestore.indexes.json`, `firebase.json`, `vercel.json`, `.env.example`,
and the `/api` proxy). The app uses real Google sign-in + Firestore as soon as the
`VITE_FIREBASE_*` variables are present, and live prices once `VITE_USE_MARKET_PROXY=true`.

### 1. Firebase (auth + database)

1. Go to the [Firebase console](https://console.firebase.google.com/) → **Add project**.
2. **Build → Authentication → Get started → Sign-in method →** enable **Google**.
3. **Build → Firestore Database → Create database** → start in **production mode** → pick a region.
4. **Project settings (⚙) → General → Your apps → Web (`</>`)** → register an app → copy the
   `firebaseConfig` values into `.env.local` (see [Environment variables](#environment-variables)).
5. **Authentication → Settings → Authorized domains →** add your Vercel domain (e.g.
   `your-app.vercel.app`) and `localhost`.
6. Deploy the security rules + indexes (install the CLI once with `npm i -g firebase-tools`):
   ```bash
   firebase login
   firebase use --add            # select your project
   firebase deploy --only firestore:rules,firestore:indexes
   ```
   Rules scope every document to its owner (`request.auth.uid`); see `firestore.rules`.

### 2. Vercel (hosting + market-data proxy)

1. Push this repo to GitHub and **Import** it at [vercel.com/new](https://vercel.com/new).
   The framework preset is **Vite**; `vercel.json` sets the build + SPA rewrites and the
   `/api` functions are detected automatically.
2. **Project → Settings → Environment Variables** — add the `VITE_FIREBASE_*` client vars and,
   for live prices, the **server-side** market keys (`FINNHUB_API_KEY`, `COINGECKO_API_KEY`)
   and `VITE_USE_MARKET_PROXY=true`. Server keys are used only by `/api` and never reach the
   browser.
3. **Deploy.** Add the resulting domain to Firebase **Authorized domains** (step 1.5).

Market keys are free to obtain: [Finnhub](https://finnhub.io) (stocks/ETFs) and
[CoinGecko](https://www.coingecko.com/en/api) (crypto, key optional). Without them the app
keeps working on the mock provider.

---

## Environment variables

Copy `.env.example` to `.env.local` and fill in what you have — **everything is optional**.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` … `VITE_FIREBASE_APP_ID` | client | Enable Google sign-in + Firestore. Omit for demo mode. |
| `VITE_USE_MARKET_PROXY` | client | `true` to use live prices via `/api`; else mock provider. |
| `FINNHUB_API_KEY` | server (`/api`) | Stocks/ETFs upstream. Never exposed to the browser. |
| `COINGECKO_API_KEY` | server (`/api`) | Crypto upstream (optional). |
| `CRON_SECRET` | server (cron) | Guards `/api/cron/portfolio-snapshot`. Only needed to enable the daily cron. |
| `FIREBASE_SERVICE_ACCOUNT` | server (cron) | Service-account JSON for server-side snapshot writes. Only needed to enable the cron. |

### Snapshot history & the daily cron

The Portfolio value chart and Accounts cash chart read daily points from
`users/{uid}/portfolioSnapshots` and `users/{uid}/accountSnapshots`. These are written
**client-side on every app open** (works in demo and Firebase modes, no server needed) —
that is the primary mechanism. A **Vercel cron** (`api/cron/portfolio-snapshot.ts`, scheduled
`0 18 * * *` in `vercel.json`) backfills points for days a user doesn't open the app.

The cron is **deployed but dormant by default** — it needs server-side Firestore writes
(via `firebase-admin`, already a dependency), so it does nothing until you set (1) a
`FIREBASE_SERVICE_ACCOUNT` JSON env and (2) `CRON_SECRET`; without the secret every call is
rejected. Verify locally with `vercel dev` then
`curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/portfolio-snapshot`.

No composite Firestore index is required: the snapshot collections are read by fetching the
subcollection and sorting client-side (single-field `date` ordering is auto-indexed).

---

## Architecture

```
src/
├── components/{charts,common,forms,layout}   # presentational; explicit empty/loading/error states
├── pages/                                     # one per route
├── hooks/                                     # TanStack Query hooks (the UI↔data boundary)
├── services/
│   ├── data/            # storage-agnostic CRUD: Firestore + localStorage(demo) backends
│   ├── firestore/       # one typed service per collection
│   ├── marketData/      # MarketDataService: Mock + Proxy providers
│   ├── calc/            # pure building blocks (positions, goal forecast, snapshot payload)
│   ├── derive/          # the single source of truth — composes calc into one bundle
│   ├── migrations/      # idempotent, non-destructive per-user data migrations
│   ├── auth/            # auth abstraction (Firebase Google / mock demo)
│   └── importExport/    # SheetJS engine + per-entity schemas
├── store/               # Zustand (UI/global state only)
├── types/ · utils/ · locales/ · routes/ · constants/ · styles/
api/                     # Vercel serverless market-data proxy (holds keys)
```

Key decisions (see `TODO.md` for the full log):

- **Demo-first** — a backend/auth/market abstraction means the app is fully usable with no keys.
- **Transaction-based portfolio** — positions are never stored; everything is derived.
- **Net worth is derived**, never edited; captured into idempotent **daily snapshots**
  (one per day, written on app open, keyed by date) that power the history charts.
- **No external API in the browser** — all market data goes through `MarketDataService` and,
  in production, the `/api` proxy.

## Single source of truth (derivation layer)

Every page reads its numbers from one pure function — `deriveFinance()` in
`src/services/derive/` — exposed to the UI through the `useDerivedFinance` hook. No page
recomputes net worth, account balances, goal progress or savings on its own, so a value
entered in one place propagates everywhere instantly and consistently.

**Primary (stored) state — the only things actually written:**

- **Portfolio transactions** (Buy/Sell) — the source for all investment value and "invested this month".
- **`holdingAccountMap`** — a per-user `{ [symbol]: investmentAccountId }` map at
  `users/{uid}/settings/holdingAccountMap`. Unset symbols default by asset class to the primary
  Broker (stocks/ETFs) or primary Crypto account.
- **Accounts** — cash/bank/savings keep a manual `balance`; broker/crypto carry **no** manual
  balance (it's derived). `legacyBalance` preserves a migrated manual balance for one release.
- **Goals** — `targetAmount`, `targetDate?`, `linkedAccountIds[]`, and a `manualCurrentAmount`
  fallback used only when no accounts are linked.
- **Monthly entries** — `month`, `income` (+ optional `incomeBreakdown`), `endCash`. `saved`,
  `expenses` and `invested` are **not** stored — they're derived.

**The derivation graph (all computed at read time):**

```
transactions ─┬─ derivePortfolio ──────────────┐
              │                                 ├─ investment account balance = Σ market value of mapped holdings
holdingAccountMap, accounts ─ deriveAccountBalances ─┬─ Total Invested  (== portfolio value, asserted to the cent)
                                                     ├─ Total Cash      (Σ cash/bank/savings only — never trading/crypto)
                                                     └─ net worth = cash + invested
goals ─ deriveGoalCurrent (Σ linked balances, else manual) ─ deriveGoal ─ progress · forecast
transactions + monthly ─ deriveMonthlyEngine ─ startCash (chained) · invested · netDeployed ·
                                               savings = netDeployed + ΔCash · %Saved · %Invested · %Total
                                               └─ trailing-average savings ─→ goal forecast & Planning prefill
```

**Locked decisions:**

1. **Portfolio → Accounts** — broker/crypto balances are derived read-only from the portfolio
   (with a dev assertion that Total Invested reconciles with portfolio value to the cent).
2. **Accounts → Goals** — a goal's current amount is the sum of its linked accounts' balances;
   linking a goal to a broker account makes it track the portfolio automatically.
3. **Monthly Finance** — the user enters only income and end-of-month cash; start cash chains from
   the prior month (the earliest seeds from **Total Cash**, cash accounts only). Savings uses *net*
   deployed (Buys − Sells) so a sell that already raised end cash isn't double-counted.

**Migrations** (`src/services/migrations/`, run once per user on app open, idempotent &
non-destructive — legacy values preserved for one release):

- `migrateHoldingAccountMap` — seeds the symbol→account map by asset class (auto-creating a primary
  account if a held class has none) and moves manual broker/crypto balances into `legacyBalance`.
- `migrateGoals` — copies each goal's typed amount into `manualCurrentAmount`, defaults `linkedAccountIds`.
- `migrateMonthly` — maps `salary`→`income` and back-solves `endCash` by chaining ΔCash from the
  cash base, so derived savings reproduce the old figures.

## Status

All eight build phases plus the interconnected-system rebuild are complete — see [TODO.md](./TODO.md).
