# Wealth Tracker

A modern personal-finance & investment tracker — net worth, portfolio, goals and monthly
finances — built as a premium fintech web app. Base currency **EUR**, multi-currency-ready.

> Full setup, Firebase + Vercel deployment steps and `.env.example` are finalised in Phase 8.
> Until then, the app runs locally with a mock market-data provider and seed data — **no API
> keys required**.

## Tech stack

React 19 · TypeScript (strict) · Vite · TanStack Query · Zustand · React Router · TailwindCSS ·
i18next (pt-PT / en-GB) · Apache ECharts · Firebase Auth + Firestore · SheetJS · Vercel.

## Develop

```bash
pnpm install
pnpm dev          # start the dev server
pnpm build        # typecheck + production build
pnpm lint         # eslint
pnpm test         # vitest (smoke tests)
```

Requires Node ≥ 20 and pnpm (provision via `corepack enable pnpm`).

## Status

See [TODO.md](./TODO.md) for the live phase checklist.
