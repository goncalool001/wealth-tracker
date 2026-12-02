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

### Phase 2 — Auth + data layer ✅ done
- [x] Firebase init (graceful no-config → demo mode), auth abstraction (Google + mock demo)
- [x] `ProtectedRoute` + premium Login page + user menu (sign out); full auth cycle verified
- [x] Domain types in `src/types/` (Account, Transaction, Goal, MonthlyEntry, DailySnapshot, AppUser, UserSettings)
- [x] Data layer: backend abstraction (Firestore + localStorage demo) + per-collection CRUD services
- [x] Demo seed data (5 accounts, 6 txns, 3 goals, 6 months), idempotent, per-user scoped
- [x] `firestore.rules` (owner-scoped) + `firestore.indexes.json` + `.env.example`
- [x] Per-user isolation verified (uid-scoped storage keys + unit test + rules)
- [x] Green checks (tsc 0 · build · lint · 4 tests · dev no console errors) + vendor chunk splitting + commit

### Phase 3 — Accounts vertical slice ✅ done
- [x] Accounts CRUD (create/edit/delete), validated form in a modal, sorted list
- [x] Empty / loading (skeletons) / error (retry) states
- [x] Total Cash / Total Invested / Total EUR aggregation (fx util, mock rates)
- [x] Optimistic updates + rollback via reusable `createEntityHooks` factory
- [x] Reusable primitives locked: Modal, ConfirmDialog, Toaster, form fields, StatCard, Skeleton, ErrorState
- [x] Green checks (tsc 0 · build · lint · 6 tests · dev no console errors) + commit; verified create/read/update/delete in browser

### Phase 4 — Portfolio + market data ✅ done
- [x] `MarketDataService` abstraction + Mock (deterministic, hourly drift) & Proxy providers
- [x] `/api/price` + `/api/asset` Vercel functions (Finnhub stocks + CoinGecko crypto, keys server-side)
- [x] `usePrices` (per-symbol cache, refetch on load + hourly), transaction CRUD + lookup-to-autofill
- [x] `derivePortfolio` (qty, avg cost, market value, P/L €/%, allocation %) — average-cost, EUR
- [x] ECharts (modular core) allocation donut + top-holdings bar, theme-aware; positions table + transactions list
- [x] Green checks (tsc 0 · build clean · lint · 8 tests · dev no console errors) + commit; verified charts/table/lookup in browser

### Phase 5 — Goals + Monthly + Net Worth + Snapshots ✅ done
- [x] Goal CRUD + ECharts gauge per goal + status + completion forecasting (from avg monthly contribution)
- [x] Monthly Finance CRUD (upsert by month id) + derived rates (savings/investment/surplus) + history charts (savings-rate bar, income vs expenses)
- [x] Derived Net Worth (`useNetWorth`, no double-counting) + on-open idempotent daily snapshots (`useEnsureSnapshot`)
- [x] Seeded ~90 days of demo snapshots for history charts
- [x] Green checks (tsc 0 · build clean · lint · 12 tests) + commit

### Phase 6 — Dashboard ✅ done
- [x] 6 KPI cards (Net Worth, Portfolio Value, Cash, Savings Rate, Goal Progress, Monthly Contribution) from derived data
- [x] Net Worth area chart + Portfolio growth line (from snapshots) + Savings-rate bar (from monthly)
- [x] Reusable TrendChart + extracted SavingsRate/IncomeExpense charts; welcome empty state
- [x] Green checks (tsc 0 · build clean · lint · 12 tests · dev no console errors) + commit; verified KPIs + charts in browser

### Phase 7 — Import/Export + Quick Actions + PWA + polish ✅ done
- [x] SheetJS import/export for Accounts/Transactions/Goals/Monthly — schema-driven engine, templates, preview, per-row validation + error reporting, confirm-before-write (xlsx lazy-loaded)
- [x] FAB quick actions (Add Transaction/Goal/Account/Month) — global quick-add modals
- [x] PWA: manifest + service worker (vite-plugin-pwa, autoUpdate, offline precache), SVG + maskable icons
- [x] Polish: FAB mobile clearance, consistent spacing
- [x] Green checks (tsc 0 · build clean · lint · 12 tests · dev no console errors) + commit; verified FAB, import preview/validate/confirm in browser

### Phase 8 — Deliverables ✅ done
- [x] README (features, run, ordered Firebase + Vercel setup/deploy, env table, architecture)
- [x] `.env.example` (client + server vars), `firestore.rules`, `firestore.indexes.json`
- [x] `firebase.json` (rules/indexes deploy) + `vercel.json` (SPA rewrites excluding /api)
- [x] Seed/demo data + mock provider verified usable with zero keys
- [x] Final green checks: tsc 0 · build clean · lint · 12 tests · dev no console errors

## Decisions / notes
- Toolchain: Node v24 + pnpm via corepack (shim in `%AppData%\npm`). Spec pinned Node 20; using installed v24.
- Market upstream behind `/api`: Finnhub (stocks/ETFs) + CoinGecko (crypto). App fully usable on mock provider with zero keys.
- Tailwind v3 chosen (mature, explicit config + `darkMode: 'class'`).

## Planning page — FIRE + Investment calculators (extension)

### Phase A — calc layer ✅ done
- [x] `services/calc/planning.ts` types (contribution schedule, projection, solver, FIRE)
- [x] `projection.ts` — monthly engine (nominal + real, schedule, begin/end timing, crossover) + `validateSchedule`
- [x] `solver.ts` — bisection solve-for (end/start/return/length/contribution); no-solution + unsupported states
- [x] `fire.ts` — FIRE number, time-to-FI, progress, Coast FIRE (reuses the engine in real terms)
- [x] Vitest: hand-checked projection (1000@12%→1120; €100/mo→1200), solver, FIRE (567 months to FI) — 15 new tests
- [x] Green checks (tsc 0 · build · lint · 27 tests) + commit

### Phase B — UI ✅ done
- [x] `/planning` route + nav entry (Calculator icon), segmented FIRE/Investment page
- [x] `planningStore` (persist `wt-planning`) + prefill hooks (`usePlanningDefaults`, one-time + "Reset to my data") + `useDebouncedValue` + `usePlanning`
- [x] `ContributionScheduleEditor` (add/remove + inline gap/overlap/coverage validation)
- [x] `SegmentedControl` + `SliderField`; solve-for swaps the read-only field; contribution-solve disabled (hint) on multi-phase
- [x] FIRE: gauge + result cards + projection chart (FIRE-number reference + FI marker); Investment: nominal/real cards + stacked-area chart + year table
- [x] i18n (pt-PT/en-GB), debounced live recompute, persistence, empty/loading states
- [x] Green checks (tsc 0 · build clean · lint · 27 tests) + browser-verified (prefill, solve-for, multi-phase, gap error, light/dark, pt-PT, mobile, reload) + commit
- [x] Refinements (user feedback): **Simple/Advanced** mode toggle (simple = single contribution, fewer inputs); contiguous schedule (derived `fromYear` + clamped `toYear` → invalid ranges/gaps impossible, validation removed); return sliders to **20%**; solver **clamps to closest** value instead of "no solution"; StatCard overflow-proof (truncate + title) + compact values so large figures never spill

## Planning redesign (UX audit → premium decision tool)

### R1 — Quick wins (5 non-negotiables) ✅ done
- [x] Register MarkLine/MarkPoint/MarkArea in `Chart.tsx` (FIRE/end-value reference lines now actually render)
- [x] `NumberStepper` (typed input + −/+ steppers, suffix, clamp, keyboard) replaces `SliderField` everywhere; `SliderField` removed
- [x] Conditional salary + salary-growth (shown only when a phase uses % of salary)
- [x] Full-width top KPI row (`PlanningKpiRow`) + headline answer line (`PlanningHeadline`)
- [x] Hero-chart pass: full width, soft gradient fill, end-value `markLine` label; shared `hexAlpha` util
- [x] Green checks (tsc 0 · build · lint · 25 tests · dev no console errors) + browser-verified + commit

### R2 — Results-first layout ✅ done
- [x] `PlanningShell` (sticky input rail + mobile-collapsible "Adjust inputs"); both calculators refactored
- [x] Extract shared `ProjectionChart` (multi-line, gradient, reference lines, milestone markPoints, end-label); FireProjectionChart now a thin caller
- [x] Green checks + browser-verified (desktop sticky rail, mobile collapse, FIRE chart via ProjectionChart) + commit

### R3 — Required-contribution + FIRE motivational ✅ done
- [x] Investment Simple "Project forward / Reach a goal" toggle → solves for the **required monthly contribution** (no "Solve for" jargon); monthly input hidden, target shown
- [x] Required-contribution hero: Target-icon headline ("Invest €793/mo for 30y to reach €1m") + highlighted "Required monthly investment €793/mo · to reach …" card; whole-euro monthly formatting
- [x] FIRE Coast card redesigned (number + reached/not status + inline plain-language Coast FIRE explanation)
- [x] Green checks (tsc 0 · build · lint · 25 tests · dev no console errors) + browser-verified (reach-goal solve, both themes) + commit

### R4 — Scenario analysis ✅ done
- [x] Pure `services/calc/scenarios.ts` (delta defs: +€100/mo, +€500/mo, +1% return, −10% expenses; per-tab applicability) + 5 unit tests
- [x] `useScenarios` (`useInvestmentScenarios`/`useFireScenarios`) runs the engine per active scenario; `activeScenarios` persisted in the store with `toggleScenario`
- [x] `ScenarioBar` what-if chips + `ScenarioDeltas` Δ table (FIRE → years-to-FI; Investment → end balance); shared `scenarioColors` so dots match chart lines
- [x] FIRE chart overlays dashed scenario lines (+legend); Investment adds a "Scenario comparison" ProjectionChart (forward mode only)
- [x] Green checks (tsc 0 · build · lint · 30 tests · dev no console errors) + browser-verified (both tabs, Δ table, both themes) + commit

### R5 — Milestones + insight engine ✅ done
- [x] Pure `services/calc/milestones.ts` (`deriveMilestones` interpolated crossings + `visibleMilestones`) + 3 unit tests; `MilestoneLadder` (reached ✓ + year / next goal) on both tabs
- [x] Milestone pins on the charts: FIRE via ProjectionChart markPoints, Investment via `InvestmentAreaChart` markPoints
- [x] Pure `services/calc/insights.ts` (`deriveInvestmentInsights`/`deriveFireInsights` → growth split, crossover, +€100/mo impact, progress, Coast status) + 4 unit tests; `InsightCards` with worked numbers
- [x] Green checks (tsc 0 · build · lint · 37 tests · dev no console errors) + browser-verified (both tabs, insights + ladder + pins) + commit

### R6 — Premium polish ✅ done
- [x] `useCountUp` (easeOutCubic, reduced-motion aware) + `CountUp`; KPI values animate (count-up) on change — wired through `StatCard`/`PlanningKpi` on both tabs
- [x] Entrance animations (`animate-slide-up` KPI row, `animate-fade-in` headline); insight cards lift + border highlight on hover; smoother chart easing (`cubicOut`, 700ms)
- [x] Green checks (tsc 0 · build · lint · 37 tests · dev no console errors) + browser-verified (count-up rolls €546k→€532.7k on SWR change, no console errors) + commit

**Planning redesign complete** — all 6 phases (R1–R6) shipped: results-first premium decision tool with steppers, hero charts, required-contribution framing, scenarios, milestones, insights, and count-up polish.

## Planning "Input rail" handoff redesign ✅ done

Implemented `design_handoff_planning_redesign/` (Option 1 — input rail + hero chart), recomposing the existing components.
- [x] `PlanningShell` rebuilt: `inputs` + `railSummary` + hero `chart` + full-width `below`; rail and chart columns stretch to equal height; mobile collapse retained
- [x] **Rail summary** (the new piece) `RailSummary.tsx`: FIRE progress ring (`rgb(var(--c-*))` tokens) + invested/target; Investment contributions-vs-growth stacked bar + legend — sits flush at the rail bottom, no dead space
- [x] Hero chart fills the column height: `ChartCard` `fill` mode (absolute-positioned chart breaks the echarts %-height feedback loop, `min-h-[340px]` floor for mobile) + `Chart` ResizeObserver so echarts tracks the container
- [x] Scenario chips moved into the chart-card header (`ScenarioBar` `compact`); Investment hero is now a balance-area + dashed-contributions `ProjectionChart` (stacked-area `InvestmentAreaChart` removed — its breakdown lives in the rail summary)
- [x] `StatCard` progress bar (FIRE Progress KPI); per-tab page subtitle; `chart.*`/`rail.*`/`subtitle.*`/`series.balance` i18n (en-GB + pt-PT)
- [x] Green checks (tsc 0 · build · lint · 37 tests · dev no console errors) + browser-verified all four states (FIRE/Investment × Simple/Advanced), light + dark, mobile rail-collapse; Dashboard/Portfolio charts unaffected by the `Chart` change

### Mock-fidelity pass (design-handoff feedback) ✅ done
- [x] Removed milestone bubbles from charts + the MilestoneLadder (deleted `milestones.ts` + ladder; charts no longer pass markPoints)
- [x] Replaced the +€/mo scenarios with **Current / Optimistic / Pessimistic** return bands (`ScenarioPills` in the chart header; ±2pp dashed green/red overlays; store `bands` flags). Removed `ScenarioBar`/`ScenarioDeltas`/`useScenarios`
- [x] FIRE Simple inputs now exactly 6 fields in 2 cols × 3 rows (Current invested · Annual expenses / Withdrawal rate · Real return / Current age · Monthly savings); removed the "Prefilled…" hint and "(today's money)"; shortened labels
- [x] Bottom **Breakdown** table on both tabs with a Year/Month toggle — Period · Contributions · Balance · Real (+ % of FIRE on the FIRE tab); engine gains an additive `emitMonthly`
- [x] Mock wording: headline "On track to reach financial independence in N years — at age A, in {{Mon YYYY}}", KPI sub-captions, FIRE chart age axis (to 72), "Now" on the investment axis
- [x] Fixed a cold-load bug where the `Chart` ResizeObserver wrapper rendered every ECharts chart empty (only looked fine after HMR): fixed-height charts use the direct renderer; fill charts mount with a measured pixel height
- [x] Green checks (tsc 0 · build · lint · 34 tests · dev no console errors) + browser-verified all four states, age-axis fan (opt/pess), breakdown month/year, no pins, desktop fill + mobile collapse

## Interconnected system — shared derivation layer (in progress)

Goal: one single source of truth via a pure `src/services/derive/` layer, exposed through
`useDerivedFinance`. No page recomputes net worth, account balances, goal progress, or savings on
its own. Locked decisions: (1) broker/crypto balances derived read-only from Portfolio; (2) goal
current amount derived from linked accounts; (3) Monthly savings = `netDeployed (Buys−Sells) + ΔCash`.
`holdingAccountMap` stored at `users/{uid}/settings/holdingAccountMap` (subcollection).

### Phase 1 — Derivation layer + `useDerivedFinance` ✅ done
- [x] `src/utils/round.ts` (shared `round2`; `snapshot.ts` now imports it — no behaviour change)
- [x] `src/services/derive/{types,deriveFinance,index}.ts` — pure orchestrator composing existing
      `derivePortfolio`/`deriveAccountTotals`/`deriveNetWorth`/`deriveMonthlyRates`/
      `averageMonthlyContribution`/`sortByMonth`/`deriveGoal` into one `DerivedFinance` bundle
- [x] `src/hooks/useDerivedFinance.ts` — wires the raw collection hooks + live prices into the
      orchestrator (created but not yet consumed; pages unchanged this phase)
- [x] `deriveFinance.test.ts` — golden test (composition matches per-function outputs) + concrete
      fixture figures + empty-state; 3 new tests
- [x] Green checks (tsc 0 · build · lint · 37 tests) + commit

### Phase 2 — Portfolio ↔ Accounts (holdingAccountMap, read-only invested balances) ✅ done
- [x] `holdingAccountMap` type (`types/settings.ts`) + `settingsService` (`users/{uid}/settings/holdingAccountMap`) + `useHoldingAccountMap` hook + `queryKeys.holdingAccountMap` + firestore.rules subcollection block
- [x] `deriveAccountBalances` (symbol→account; explicit map wins, else stock/etf→primary Broker, crypto→primary Crypto; `primaryAccountOfType` = earliest-created); unassigned bucket so nothing is dropped
- [x] Bundle: Total Invested = portfolio market value; `investedReconciles` dev assert (to the cent); `accountBalances` exposed; `Account.legacyBalance?`
- [x] UI: AccountForm hides balance for broker/crypto (derived hint); AccountCard read-only derived balance + "From Portfolio" badge + holdings tooltip; AccountsPage reads derived totals/balances; PositionsTable "Account" selector → `holdingAccountMap`
- [x] Migration `migrateHoldingAccountMap` (idempotent per-uid flag, non-destructive): seeds map by class (auto-creates primary if needed), moves manual investment balance → `legacyBalance`; wired via `runMigrations` in `useInitAuth`
- [x] i18n (en-GB + pt-PT): `accounts.fromPortfolio`/`derivedBalanceHint`, `portfolio.table.account`, `portfolio.account.auto*`
- [x] Green checks (tsc 0 · build · lint · 49 tests) + browser-verified (Accounts badges/totals, Portfolio selector, reconciliation €12,633.57, no console errors) + commit

### Phase 3 — Accounts ↔ Goals (linkedAccountIds, derived current) ✅ done
- [x] Goal type: removed stored `currentAmount`; added `linkedAccountIds[]` + `manualCurrentAmount`
- [x] `deriveGoalCurrent` (Σ linked account balances in goal currency via `fromEur`, else manual fallback; defensive `?? []` for un-migrated data); `deriveGoal(goal, current, avg)` signature; bundle `GoalRow.current`
- [x] GoalForm "Funded by accounts" toggle multi-select (hides manual field + shows derived hint when linked); GoalCard shows derived `current` + "from linked accounts" + shared-accounts hint; GoalsPage reads `finance.goals`
- [x] `buildSnapshot` now takes precomputed `goalProgress`; `useEnsureSnapshot` computes it from derived currents (so snapshot history can't drift)
- [x] DashboardPage goal progress + import/export + seed switched to `manualCurrentAmount`/`linkedAccountIds`
- [x] Migration `migrateGoals` (idempotent, non-destructive): copies legacy `currentAmount` → `manualCurrentAmount`, defaults `linkedAccountIds: []`; added to `runMigrations`
- [x] i18n (en-GB + pt-PT): `goals.fields.fundedBy`, `fundedByHint`/`fundedByEmptyHint`, `fromLinked`, `sharedAccounts`, `noAccounts`
- [x] Green checks (tsc 0 · build · lint · 56 tests) + browser-verified (goal cards show derived currents, funded-by toggle hides manual field + shows hint, clean reload no errors) + commit

### Phase 4 — Monthly Finance redesign ✅ done
- [x] MonthlyEntry: removed `salary`/`expenses`/`saved`/`invested`; inputs are `income` + `endCash`; added `startCash?` (earliest-month seed), `incomeBreakdown?`, `needsEndBalance?`
- [x] `services/derive/monthlyEngine.ts`: `deriveMonthlyTxTotals` (per-month Buy/Sell EUR), `deriveMonthlyEngine` (startCash chained from prior endCash / Total Cash seed; `savings = netDeployed + ΔCash`; expenses; rates; needs-end-balance → null savings), `averageMonthlySavings` (trailing net savings)
- [x] `monthlyEngine.test.ts`: both worked examples (3000/5000→5500/Buys800 → 1300 @ 43.3%; Sells 300 → 1000 @ 33.3%), chaining, startCash override, income-0, needs-end-balance, tx totals, avg (9 tests)
- [x] Bundle `DerivedMonthly` = `{ rows: MonthlyComputed[], latest, avgMonthlySavings }`; goal forecast + Planning prefill now read trailing-average net savings; removed `deriveMonthlyRates`/`averageMonthlyContribution`
- [x] UI results-first: MonthlySummaryCards (Savings Rate/Savings/Expenses/Invested), MonthlyList (derived savings + sells breakdown + needs-end-balance prompt), MonthlyForm (income + endCash prefilled from Total Cash), 3 charts (savings-rate, income/expenses/savings stacked, net deployed), MonthlyPage/Dashboard via `finance.monthly`
- [x] Migration `migrateMonthly` (idempotent, non-destructive via `update`): salary→income, back-solves endCash by chaining ΔCash≈old `saved` from the cash base; legacy fields preserved. Import/export + seed updated (income/endCash; a VWCE buy moved to 2026-04 so a month shows net deployed)
- [x] i18n (en-GB + pt-PT): `monthly.savings`, `needsEndBalance`, `deployedBreakdown`, `charts.netDeployed`, `fields.income/endCash/*Hint`
- [x] Green checks (tsc 0 · build · lint · 66 tests) + browser-verified (migration back-solved demo months, results cards + charts render, Add-month prefills endCash 15651, no errors) + commit
- [ ] Deferred: incomeBreakdown editor UI (field exists; income entered as a single total for now)

#### Phase 4 refinements (user feedback) ✅ done
- [x] Confirmed the cash baseline (endCash prefill + "Saved") uses **Total Cash only** (bank/savings/cash; broker/crypto excluded); investment activity enters only via net deployed
- [x] Three rates in the engine: **% Total** (savings/income) = **% Saved** (ΔCash/income) + **% Invested** (netDeployed/income); identity unit-tested
- [x] `deriveMonthlyAverages` (all-time avg income/savings/expenses/invested + the three rates); summary cards now show **latest value + all-time average** per metric (6 cards: 3 rates + savings/expenses/invested €)
- [x] "Record at the end of each month" reminder banner on the Monthly page
- [x] Bar-chart data labels: savings-rate %, net-deployed €, and stacked income/expenses/savings with **per-segment labels + income total label on top**
- [x] Green checks (tsc 0 · build · lint · 68 tests) + browser-verified (cards latest+avg, reminder, chart labels + totals)

### Phase 5 — Cohesion ✅ done
- [x] Consolidated every page/hook onto `useDerivedFinance`: removed `useNetWorth` + `usePortfolio` hooks; `deriveNetWorth`/`deriveAccountTotals` reduced to types (drift traps removed); `useEnsureSnapshot`, DashboardPage and PortfolioPage now read only the bundle
- [x] Cross-links: account "From Portfolio" badge → Portfolio (holdings tooltip); goal "from linked accounts" → Accounts; month invested/breakdown → Portfolio
- [x] e2e propagation test (`deriveFinance.e2e.test.ts`): one Buy → +€500 across portfolio, broker balance, Total Invested, net worth, linked goal, month invested/savings — all reconciling to the cent
- [x] README section documenting the derivation graph, locked decisions and migration behaviour
- [x] **Adversarial review** of the full 5-phase refactor (fan-out by dimension, each finding verified) → fixed 10 confirmed findings:
  - `investedReconciles` now sums the real per-account partition (was tautological); added `investmentBalanceEur`
  - Unassigned-holdings row on Accounts so the list reconciles to Total Invested
  - `cash` removed from the transaction asset-type picker (prevented cash double-count)
  - `fx.getRateToEur` warns in DEV on an unknown currency instead of silently using 1
  - PortfolioPage + DashboardPage fully read the bundle (aggregate `goalProgressPct` added); no inline recompute
  - Monthly engine no longer advances the start-cash chain from a `needsEndBalance` month
  - Bar charts render unknown months as gaps (null), not 0%/€0
  - GoalForm guards `manualCurrentAmount ?? 0`; `usePrices` returns a content-stable Map (fixes the per-render re-derivation + snapshot retry loop)
- [x] Green checks (tsc 0 · build · lint · 67 tests) + browser-verified (Dashboard==Portfolio value via client-side nav → no drift; cash excluded from tx form; cross-links)

**Interconnected-system rebuild complete** — all 5 phases shipped. One source of truth (`services/derive`), every page reads `useDerivedFinance`, editing one input propagates everywhere and reconciles to the cent.

## Visual enhancements (Portfolio / Accounts / Dashboard)

Scope decisions: **client-first + scaffold server** (charts + on-open snapshots work in demo now; cron + scrapers are documented, ready-to-enable on a Firebase+Vercel deploy). Geography: **bar + map**.

### Phase 1 — Portfolio line chart + daily snapshot cron ✅ done
- [x] New collections `users/{uid}/portfolioSnapshots` + `accountSnapshots` (types, services, queryKeys, `usePortfolioSnapshots`/`useAccountSnapshots`)
- [x] `useEnsureSnapshot` writes all three snapshots on open (idempotent, batched) from the bundle; ~90-day demo history seeded for all three (consistent trends)
- [x] `PortfolioHistory` chart: Market Value (area-gradient line) + Total Cost (dashed) + P/L (bars on a secondary axis); collapsible, crosshair tooltip, 30/90/180/365 toggle (`ChartRangeToggle`, Zustand), empty state, theme-aware
- [x] Cron scaffold `api/cron/portfolio-snapshot.ts` + pure `api/_derive.ts`; CRON_SECRET guard; `vercel.json` schedule `0 18 * * *`; firestore.rules for both collections; README + .env.example (`CRON_SECRET`, `FIREBASE_SERVICE_ACCOUNT`)
- [x] No composite index needed (client-side sort; single-field date auto-indexed) — documented
- [x] Green checks (tsc 0 · build · lint · 67 tests) + browser-verified (chart renders 3 series + dual axis + crosshair tooltip, 91 snapshots seeded, range toggle works, no console errors) + commit

### Phase 2 — Portfolio sector/country intelligence ✅ done (pending review fixes)
- [x] Unified `AssetMetadata` type (WeightedItem; countries/sectors/industries; source); `aggregatePortfolioExposure` + `exposureContributors` pure in `services/derive` (4 unit tests: 2 stocks, ETF+stock, partial, zero)
- [x] `useAssetMetadata` hook: override → cache (TTL 30d ETF / 7d stock) → hardcoded crypto → scraper via /api (Promise.allSettled, attempted-ref guard, cache write + invalidate)
- [x] Scrapers `api/etf-metadata.ts` (JustETF/ISIN, 30d) + `api/stock-metadata.ts` (Yahoo/symbol, 7d) + `api/_scrape.ts` (regex, rate-limit, never-500) — scaffold, regex tuned on deploy; crypto hardcoded; manual overrides at `users/{uid}/assetMetadataOverrides`
- [x] Breakdown visuals: SectorDonut (top-3 contributor tooltips), IndustryBar (top 10), CountryBreakdown (map bubbles by centroid + flags / bar toggle, geoView Zustand, Other bucket); coverage banner + AssetMetadataForm override editor (weights ≤100 validation)
- [x] ISIN field on transactions (type + form for ETFs + import/export); world-map note (ECharts 5 has no built-in map → centroid bubbles, documented in countries.ts)
- [x] Demo seeds assetMetadataCache (AAPL/MSFT/VWCE); firestore.rules for cache + overrides; owner-scoped
- [x] Green checks (tsc 0 · build · lint · 72 tests) + browser-verified (donut/industry/geography map+bar render, toggle works, no console errors)
- [x] Adversarial review (5 dimensions) → fixed 14 findings: metadata-hook retry now bounded (attempt-count, not permanent-strand) + validates `/api` shape + crypto TTL; empty overrides blocked in the form; contributors merged per symbol + unrounded; chart tooltip/`maxWeight` guards; scrapers (Yahoo JSON-only + symbol validation, tighter row regex); cron uses real currency + writes daily_snapshots + excludes cash; snapshot netWorth derived from rounded parts. Committed.

### Phase 3 — Accounts cash chart + cash/invested donut ✅ done
- [x] `CashInvestedSummary` composition card (replaces the old 3 StatCards): cash-vs-invested donut with Net Worth in the ring centre + Total Cash / Total Invested KPI rows, each showing its share of net worth and a 30-day `TrendBadge` (▲/▼/– vs snapshot ~30d ago)
- [x] `CashInvestedDonut` (teal cash / violet invested, matches the page accents; tooltip = value · share%); `CashHistory` collapsible Total-Cash area-line chart sharing the `ChartRangeToggle`
- [x] Pure `utils/trend.ts` (`nearestByDate` closest-date pick + `pctChange` signed %, null-safe) with `daysBetweenIso` in `utils/date`; 6 unit tests
- [x] Wired into `AccountsPage` (reads `useAccountSnapshots`; trend only shows with a genuinely older baseline); loading skeleton updated; new keys in both locales (`composition`, `netWorth`, `shareOfNetWorth`, `vs30d`)
- [x] Green checks (tsc 0 · lint 0 · 78 tests · build) + browser-verified (donut + KPIs + trend arrows + cash chart render; responsive stack on mobile; no console/server errors)
- [x] Adversarial review (5 dimensions, 15 agents) → 10 confirmed = 4 real issues, all fixed: (A) 30-day trend baseline had no distance bound but a hard-coded "vs. 30 days ago" caption → now a **dynamic** age label (`vsDays_one/_other`, real elapsed days); (B) TrendBadge rendered −100% in the net=0 empty state → trend gated on `hasData`; (C) negative cash (overdraft) broke the donut/shares → pie slices clamped ≥0, shares clamped 0–100; (D) unused `accounts.composition` key → now the card heading. Also: snapshots sorted before `nearestByDate` (deterministic tie-break) + trend computed inline so `today` can't go stale.
### Phase 4 — Dashboard card averages (3M/6M/12M/all-time) ✅ done
- [x] `DashboardAverages` section: Average savings rate (%Total + Saved/Invested composition bar & legend) and Average contribution (€/month + avg income/invested) cards, over a shared `DashboardWindowToggle` (3M/6M/12M/Sempre, Zustand `dashboardWindow`). Averages via `deriveMonthlyAverages` so they never drift from Monthly Finance.
- [x] **All-time on every range toggle**: widened `ChartRangeDays`/`DashboardWindow` unions with `'all'`; `ChartRangeToggle` gains "Sempre"/"All"; PortfolioHistory + CashHistory return the full sorted history for `'all'`. tsc confirms no consumer did unguarded arithmetic on the widened union.
- [x] New keys in both locales (`charts.ranges.all`, `dashboard.windows.*`, `averagesTitle`, `avgSavingsRate`, `avgContribution`, `avgOverMonths_one/_other`).
- [x] Green checks (tsc 0 · lint 0 · 78 tests · build) + browser-verified (section renders, toggle recomputes 3M↔All, legend reconciles with headline, all-time on Portfolio toggle works, no console/server errors).
- [x] Adversarial review (5 dimensions, 13 agents) → 7 confirmed = 2 real issues, both fixed: (A) composition bar/legend used rates averaged over different null-subsets so parts didn't sum to the headline (and dis-saving months drew a misleadingly positive bar); (B) "over N months" hint overstated the sample. Fix: each card averages over one consistent subset (rate over `savingsRate!==null`, contribution over `savingsEur!==null`) so parts reconcile with the total and each hint states its real sample size; bar hidden for negative composition.

**Visual enhancements (Prompt B) — all 4 phases complete.**

#### Done 2026-12-02
- [x] **Focus the line charts on one holding.** Clicking a holding (Dashboard "Largest holdings", Portfolio Top Holdings bars, Holdings table) shows it alone in the line chart with its value, cost and range P/L; "All holdings" (or clicking it again) returns to the whole portfolio. `usePortfolioLine` + `holdingHistory`.
- [x] **1D range** on every line chart: the day's change vs yesterday's close; the line follows today's 5-minute prices (`/api/history?interval=intraday`, Yahoo) once trading has begun.
- [x] **Loan start date** (`LoanTerms.startDate`): no debt before it; from it, the original amount eases down to the stated balance, so net worth history no longer goes negative before the loan existed.
- [x] **Top industries** only shows when industries describe at least half the portfolio (fund data has sectors, not industries).

## Deferred (with reason)
- incomeBreakdown editor UI (field + storage exist; income entered as a single total)
- IncomeExpenseChart "stacks to income" visual is imperfect for overspend (negative-savings) months — figures are correct in cards/list/tooltip; chart redesign deferred
- migrateMonthly: a mid-loop write failure on retry can mis-seed the chain for remaining months (rare; recoverable by editing) — left best-effort

## Design restyle — achromatic ledger (2026-12-01) ✅ done
Design-taste review (inspector: 3–4 FAIL per screen before → 0 FAIL on all six after) and restyle in three phases:
- [x] Foundation: ink/grey chrome, near-black primary (white in dark), one data hue `--c-data` (#1d5fbf / #5b8def) on each screen's main series; Geist (now actually loaded); tabular figures; no resting shadows (`shadow-float` only on menus/dialogs); 8/6px radii; `KpiStrip` (one hairline-divided container) replaces icon-tile KPIs; neutral ramp for part-of-whole charts
- [x] Shell: top bar with text links over a centred 1200px column; New menu (quick add) + account menu (theme, language, import/export); phone sheet mounted only while open; floating button and sidebar removed
- [x] Hierarchy: Dashboard `NetWorthLead` (net worth + 30-day change + chart + linked rows); finding subtitles on Portfolio/Accounts/Goals/Monthly; accounts as one list above their history; goals grid sized by count; shared daily date-axis helper; simpler portfolio chart
- Remaining inspector WARNs (defensible): chart tick labels count toward "tiny text"; Portfolio is a long analysis screen (blocks below the fold); Goals page ends after one row of three
- Follow-ups: format Planning inputs (thousands separators / units); scenario pill colours; a PWA prompt-to-reload so a new deploy shows on the first open

## Deployment (2026-12-01)
- [x] Firebase project `wealthtracker-4c157` (Google auth + Firestore, rules published); local `.env.local` (git-ignored)
- [x] Vercel project `wealth-tracker` → https://wealth-tracker-tawny.vercel.app; `VITE_FIREBASE_*` set for production + development
- [x] Pre-deploy fixes: metadata Firestore rules, `ignoreUndefinedProperties`, `firebase-admin` dep, cron auth hole (`Bearer undefined`), ESM `.js` import extensions in `api/`, tests forced to local backend, specific sign-in error messages
- [x] Verified in prod: Firestore read/write on a real account (local), cron 401, crypto price proxy live (CoinGecko, no key)
- [x] Add `wealth-tracker-tawny.vercel.app` to Firebase → Authentication → Authorized domains (owner)
- [x] `FINNHUB_API_KEY` on Vercel (owner) + `VITE_USE_MARKET_PROXY=true` (production only — `vite dev` doesn't serve `/api`, so local stays on mock prices)
- [x] Live prices: Finnhub for US listings, Yahoo v8 chart fallback for everything else (Finnhub free tier is US-only) — EU symbols need Yahoo exchange suffixes (`VWCE.DE`, `IWDA.AS`, `MEUD.PA`)
- [x] Metadata scrapers fixed against the live sites: Yahoo profile via the embedded double-encoded quoteSummary JSON; JustETF holdings via `data-testid` rows (top 4 + "Other"). ETFs need the ISIN on the transaction for a breakdown.
- [x] Private GitHub repo `goncalool001/wealth-tracker` connected to Vercel — every push to `main` deploys to production

## Deferred (with reason)
- `userService` / cloud user-settings doc (`users/{uid}`): rules + type exist, but theme/language already persist locally via Zustand. Wire cloud sync when multi-device settings are needed.
- Lazy-load the Firebase SDK so demo mode never downloads it (vendor-firebase is ~459 kB). Revisit in Phase 7 polish.

## Open questions
- _None currently._
