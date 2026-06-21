# Handoff: Planning tab redesign (FIRE + Investment)

## Overview
A redesign of the **Planning** tab covering all four states — **FIRE / Investment × Simple / Advanced**. The goal: one consistent shell shared by both calculators, the projection chart promoted to a hero, a tighter visual link between inputs and results, and a stronger mobile experience. FIRE and Investment are visually identical; only the field set, the four KPIs, and the chart's meaning differ.

This is the **"Input rail"** layout (sticky inputs beside a hero chart), which is the direction that was approved. It maps almost 1:1 onto the existing `PlanningShell` (input rail + results split) already in the codebase.

## About the design files
The file in this bundle (`Planning Redesign Option 1.dc.html`) is a **design reference created in HTML** — a prototype showing the intended look and behavior. **It is not production code to copy.** The charts are hand-rendered SVG driven by a small projection engine purely so the mock shows realistic numbers; do **not** port that SVG/engine. The task is to **recreate this design in the existing React + TypeScript + Tailwind codebase** (`Wealth Tracker/`), reusing its established components, ECharts charts, i18n strings, Zustand stores, and CSS token system.

The mock hardcodes hex colors (e.g. `#11141c`, `#817cff`). **Every one of those is already a CSS token in the codebase** — use the token, never the hex. See the [Design Tokens](#design-tokens) mapping table.

## Fidelity
**High-fidelity.** Final colors, typography, spacing, radii, and layout. Recreate pixel-faithfully using the codebase's existing primitives (`Card`, `StatCard`, `SegmentedControl`, `NumberStepper`, `Chart`, `InsightCards`, etc.) rather than new bespoke CSS. Where the mock uses a value that already exists as a token or component, prefer the existing one.

---

## What changes vs. today

The current planning tab already has the right building blocks (`PlanningShell`, `PlanningHeadline`, `PlanningKpiRow`, `ScenarioBar`, `InsightCards`, `MilestoneLadder`). This redesign **re-composes and restyles** them; it does not throw them away. Net changes:

1. **The chart becomes the hero** — it fills the entire results column at a much larger height (~320–360px desktop) and is the visual anchor, not one card among many.
2. **The input rail gets a summary footer** — the rail column always fills the full height of the chart beside it. Below the input fields sits a summary block (see [Rail summary](#5-rail-summary-new)) so there is never dead vertical space between the rail and the chart. **This is the single most important new piece** — it was added specifically to kill the empty gap under the rail.
3. **FIRE and Investment are unified** into one shell with swappable inner content.
4. **KPI row sits above the shell**, full width, four cards.
5. **Mobile** keeps the existing "results first, Adjust inputs collapses the rail" behavior from `PlanningShell` — verify it still reads well with the larger hero chart.

---

## Screens / Views

All four states share **one layout**. Describe once, then the per-state deltas.

### Shared shell (all four states)

**Vertical order, top to bottom:**

1. **Page header** — `PageHeader` (already exists). Title "Planning" (`pages.planning.title`), subtitle (`pages.planning.subtitle`), and a right-aligned `SegmentedControl` for the FIRE / Investment tab. Keep exactly as `PlanningPage.tsx` has it.
2. **Headline sentence** — `PlanningHeadline` (already exists). Icon chip (40×40, `rounded-xl`, `bg-primary/16`, primary-colored icon) + a single bold plain-language sentence (`text-lg`/`19px`, weight 700, `text-wrap: balance`). ~22px top margin.
3. **KPI row** — `PlanningKpiRow` → four `StatCard`s in a `grid grid-cols-2 lg:grid-cols-4 gap-4`. Each card: label (`text-sm text-content-muted`) + 32×32 tinted icon chip top-right; value (`text-[26px] font-bold tracking-tight`) ; optional progress bar OR sub-caption (`text-xs text-content-subtle`).
4. **The split shell** — `PlanningShell`: `grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]`. **Change `align-items` so both columns stretch to equal height** (currently the rail is `sticky self-start`; keep sticky, but the rail's inner content must fill height — see Rail summary). Left = input column, right = hero chart.
5. **Advanced-only extra result block** (Coast FIRE card or year-by-year table) — full width, below the shell, only in Advanced.
6. **Insights** — `InsightCards`, two cards in `grid grid-cols-1 lg:grid-cols-2 gap-4`.

#### 1. Input column (left, ~340px)
A vertical flex column (`display:flex; flex-direction:column; gap:20px`) that **stretches to the full height of the chart**:
- **Input panel** card (`.card`, `rounded-2xl`, padding ~18px):
  - Top row: Simple/Advanced `SegmentedControl` (small) on the left, ghost "Reset" button (`RotateCcw` icon) on the right.
  - For Investment: a "Project / Reach goal" sub-toggle (Simple) or a "Solve for" pill group (Advanced).
  - Fields in a `grid grid-cols-2 gap-3.5`. Text fields use `.input-base` styling; numeric fields use `NumberStepper` (the −/value/+ control already in the codebase).
  - Advanced adds a "Contribution schedule" sub-section (3 stacked rows: range label + amount) below a hairline divider.
- **Rail summary** card — fills remaining height (see §5).

#### 2. Hero chart (right)
`.card`, padding ~20–22px:
- Header row: title (`font-semibold text-[15px]`) + sub-caption (`text-xs text-content-muted`); right side = scenario legend chips ("Current" / "Optimistic" / "Pessimistic") — this is the existing `ScenarioBar` concept rendered as small pills.
- The chart itself: **use the existing ECharts `Chart` component** at ~300–360px height. Do not hand-roll SVG. See [Charts](#charts).
- X-axis labels below (`text-[11px] text-content-subtle`, `flex justify-between`).

#### 3. Headline / KPI / insight content
All copy comes from i18n (`planning.*`). The mock's English copy is the reference wording — match the existing translation keys or add new ones under the same namespace.

---

### Per-state deltas

| | **FIRE** | **Investment** |
|---|---|---|
| **Subtitle** | "Model your path to financial independence." | "See what steady investing compounds into." |
| **Fields (Simple)** | Current invested, Annual expenses, Withdrawal rate (%), Real return (%), Current age, Monthly savings | Starting amount, Monthly, Return (%), Years |
| **Fields (Advanced adds)** | Target FI age, Monthly salary + Contribution schedule | Inflation (%), Salary growth (%) + Contribution schedule, "Solve for" pills |
| **KPI 1** | FIRE number (amber flame icon) | End balance (primary wallet icon) |
| **KPI 2** | Progress % (primary target icon, **with progress bar**) | Total invested (teal piggy icon) |
| **KPI 3** | Years to FI (positive trending icon) | Contributions (accent sparkles icon) |
| **KPI 4** | FI date (accent calendar icon) | Growth (positive trending icon) |
| **Chart** | Net-worth line + dashed FIRE-number line + amber FI marker dot + optimistic/pessimistic bands | Balance area (primary) + contributions line (teal, dashed) + end-value label pill |
| **Advanced extra** | **Coast FIRE** card: number + status line ("Almost there — €9K to go") + explanation | **Year-by-year breakdown** table: Year / Contributions / Balance / Real |
| **Rail summary** | Progress ring (primary) + "Toward your number €182K / €950K" | Stacked contributions-vs-growth bar + legend rows |

---

### 5. Rail summary (NEW)
The piece added to eliminate dead space under the input rail. It lives at the bottom of the input column and **flex-grows to fill** whatever height is left after the input panel, so the rail always reaches the bottom of the hero chart.

- Container: `.card`, `flex-1`, `display:flex; flex-direction:column; justify-content:center; gap:14px`.
- **FIRE:** a 74×74 SVG progress ring (track `surface-2`, fill `primary`, rounded cap, rotated −90°) with the progress % centered, beside "Toward your number" / "€182K / €950K" / a one-line note. Reuse the ring approach from `GoalGauge` if convenient.
- **Investment:** "What builds the balance" + end value, a 12px-tall stacked rounded bar (teal = contributions share, primary = growth share), then two legend rows (color dot + label + value).

---

## Interactions & Behavior
- **Tab switch (FIRE/Investment)** — `SegmentedControl`, drives `usePlanningStore().activeTab`. Swaps the entire inner content; shell, KPI grid, and chart container stay mounted.
- **Simple/Advanced** — local segmented control inside the rail; reveals the extra fields and the extra result block. Animate the reveal with the existing `animate-slide-up` utility.
- **NumberStepper / inputs** — live-recompute results on change (already wired in `FireCalculator` / `InvestmentCalculator`). The headline, KPIs, chart, and rail summary all update together.
- **Scenario chips** — toggle optimistic/pessimistic series visibility on the chart (existing `ScenarioBar` behavior).
- **Reset** — restores `usePlanningDefaults()` values.
- **Mobile (`< lg`)** — rail collapses behind the existing "Adjust inputs" button in `PlanningShell`; results (hero chart first) stack full-width. Keep this; just confirm the bigger chart and the new rail summary stack cleanly.
- **Chart hover** — ECharts tooltip showing the year/age and each series' value (use the existing `Chart` + `useChartTheme` tooltip config).

## State Management
No new global state. Continue using:
- `usePlanningStore` — `activeTab` (`'fire' | 'investment'`), per-calculator input values, `prefilledFromData`, `applyDefaults`. Add a `mode: 'simple' | 'advanced'` flag per calculator if not already present.
- `usePlanningDefaults` — seeds inputs from real account data.
- All projection math already lives in the calculators; the redesign is presentational. The rail summary's numbers (progress %, contributions vs growth split) are **derived from existing computed results** — no new fetching.

## Charts
Use the existing **ECharts** `Chart` component + `useChartTheme` — do **not** port the mock's SVG.
- **FIRE:** a line/area series for projected net worth, a `markLine` at the FIRE number (dashed, `warning` color), a `markPoint` at the FI crossover (amber dot), and two extra dashed line series for optimistic/pessimistic returns (toggled by the scenario chips). Colors: main = `primary`, optimistic = `positive`, pessimistic = `negative`.
- **Investment:** stacked/overlaid area — balance (`primary` gradient fill) with a dashed contributions line (`positive`/teal). End-value label via `markPoint` or an HTML overlay pill.
- Gradients in the mock (`gradPrimary`, `gradTeal`) → ECharts `areaStyle` linear gradients from the series color at ~0.32 alpha to ~0 alpha.
- Heights: hero ≈ 320–360px desktop. Respect `useChartTheme` for axis/grid/tooltip colors so it tracks light/dark.

## Design Tokens
**The mock's hex values are the codebase's existing dark-theme tokens.** Use the Tailwind token utilities / `rgb(var(--c-*))`, never raw hex.

| Mock hex | CSS token (dark) | Tailwind utility |
|---|---|---|
| `#08090f` (card bg / `--bg`) | `--c-bg` `8 10 15` | `bg-bg` |
| `#11141c` (`--surface`) | `--c-surface` `17 20 28` | `bg-surface` |
| `#191e29` (`--s2`) | `--c-surface-2` `25 30 41` | `bg-surface-2` |
| `#262c39` (`--border`) | `--c-border` `38 44 57` | `border-border` |
| `#edf0f5` (`--text`) | `--c-text` `237 240 245` | `text-content` |
| `#9ca4b2` (`--muted`) | `--c-text-muted` `156 164 178` | `text-content-muted` |
| `#6e7684` (`--subtle`) | `--c-text-subtle` `110 118 132` | `text-content-subtle` |
| `#817cff` (`--primary`) | `--c-primary` `129 124 255` | `text-primary` / `bg-primary` |
| `#34d399` (`--pos`) | `--c-positive` `52 211 153` | positive |
| `#f87171` (`--neg`) | `--c-negative` `248 113 113` | negative |
| `#fbbf24` (`--amber`) | `--c-warning` `251 191 36` | warning |
| `#c084fc` (`--accent`) | `--c-accent` `192 132 252` | accent |
| `#2dd4bf` (teal) | *not yet a token* | add `--c-teal`/`--c-info` or reuse `positive` |

> Note: the mock is **dark only** because that was requested for review. The codebase is **light-by-default with a `.dark` class swap.** Because the redesign uses only tokens, it will theme correctly in both — verify the light variant too. The hex→token table above is the dark palette; the same token names resolve to the light values from `index.css` automatically.

**Other tokens:**
- Radii: cards `rounded-2xl` (16px), inputs/chips `rounded-xl` (11–12px), pills `rounded-full`.
- Spacing: shell gap 24px (`gap-6`); card padding 18–24px; field grid gap 14px (`gap-3.5`).
- Type: **Inter** (already the app font). Sizes used — KPI value 26px/700; hero headline number 44px/800 (Option-2 only, not needed here); section titles 15px/600; labels 12–13px/500; captions 11–12px.
- Shadow: existing `shadow-card` / `shadow-card-dark`.
- Icons: **lucide-react** (already a dependency) — Flame, Target, TrendingUp, Calendar, Wallet, PiggyBank, Sparkles, RotateCcw, SlidersHorizontal.

## Assets
None external. All icons are lucide-react. No images. Fonts already loaded by the app.

## Files

**Design reference (this bundle):**
- `Planning Redesign Option 1 (standalone).html` — **open this one** to view the design. Self-contained, works offline in any browser. Shows the approved layout across all four states.
- `Planning Redesign Option 1.dc.html` — the editable source of the same mock (requires the design tool's runtime). Ignore both files' inline implementation; they exist only to render the mock.

**Existing codebase files to modify (`Wealth Tracker/`):**
- `src/pages/PlanningPage.tsx` — page composition; mostly unchanged.
- `src/components/planning/PlanningShell.tsx` — the rail/results split; adjust so the rail column stretches to chart height and hosts the new rail summary.
- `src/components/planning/FireCalculator.tsx` — FIRE inputs/results; re-compose into the shared shell, add Coast FIRE card + rail summary ring.
- `src/components/planning/InvestmentCalculator.tsx` — Investment inputs/results; re-compose, add year-by-year table + rail summary bar.
- `src/components/planning/PlanningHeadline.tsx`, `PlanningKpiRow.tsx`, `ScenarioBar.tsx`, `InsightCards.tsx`, `MilestoneLadder.tsx` — reuse; restyle to match the mock's spacing/sizes.
- `src/components/common/StatCard.tsx`, `Card.tsx`, `SegmentedControl.tsx`, `forms/NumberStepper.tsx` — reuse as-is.
- `src/components/charts/Chart.tsx` + `src/hooks/useChartTheme.ts` — the hero chart; add markLine/markPoint/scenario series.
- `src/styles/index.css` — add a `--c-teal` (or `--c-info`) token if you want the teal contributions series; everything else already exists.
- `src/store/planningStore.ts` — add a per-calculator `mode` flag if not present.
- `src/locales/en-GB/translation.json` + `pt-PT/translation.json` — add any new `planning.*` keys for the rail summary / Coast FIRE / table headers.

## Implementation order (suggested)
1. Stretch the `PlanningShell` rail column and add the **rail summary** slot (the core fix). Verify no dead space at any rail height.
2. Promote the chart to hero size in the results column.
3. Unify FIRE & Investment into the shared shell with swappable inner content.
4. Wire Simple/Advanced reveal + the Advanced extra blocks (Coast FIRE / table).
5. Restyle KPI row, headline, insights to the mock's spacing.
6. Verify light theme + mobile (rail collapse) + i18n.
