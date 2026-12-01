import { toEur } from '@/utils/fx';
import { derivePortfolio } from '@/services/calc/portfolio';
import { deriveGoal } from '@/services/calc/goals';
import {
  deriveAccountBalances,
  investedReconciles,
} from '@/services/derive/deriveAccountBalances';
import { deriveGoalCurrent } from '@/services/derive/deriveGoalCurrent';
import {
  averageMonthlySavings,
  deriveMonthlyAverages,
  deriveMonthlyEngine,
  deriveMonthlyTxTotals,
} from '@/services/derive/monthlyEngine';
import type { DeriveFinanceInput, DerivedFinance, GoalRow } from '@/services/derive/types';

/**
 * Pure orchestrator: derives the entire finance graph from the raw collections
 * by composing the existing calc functions. UI-free and Firebase-free, so it is
 * fully unit-testable and serves as the single source of truth for derived
 * figures — no page should recompute net worth, balances, goal progress, or
 * savings on its own.
 */
export function deriveFinance(input: DeriveFinanceInput): DerivedFinance {
  const { accounts, transactions, prices, goals, monthly, holdingAccountMap = {} } = input;

  const portfolio = derivePortfolio(transactions, prices);

  // Investment-account balances are derived read-only from the portfolio; cash
  // accounts keep their manual balance. Total Invested therefore equals the
  // total portfolio value by construction (see the reconciliation guard below).
  const accountBalances = deriveAccountBalances(
    portfolio.positions,
    accounts,
    holdingAccountMap,
    transactions,
  );
  const accountTotals = {
    totalCashEur: accountBalances.totalCashEur,
    totalInvestedEur: accountBalances.totalInvestedEur,
    totalEur: accountBalances.totalCashEur + accountBalances.totalInvestedEur,
  };
  const netWorth = {
    cashEur: accountBalances.totalCashEur,
    investmentsEur: accountBalances.totalInvestedEur,
    netWorthEur: accountBalances.totalCashEur + accountBalances.totalInvestedEur,
  };

  if (
    import.meta.env.DEV &&
    !investedReconciles(accountBalances, portfolio.summary.totalValueEur)
  ) {
    console.error('[deriveFinance] Total Invested does not reconcile with portfolio value', {
      totalInvestedEur: accountBalances.totalInvestedEur,
      portfolioValueEur: portfolio.summary.totalValueEur,
    });
  }

  // Monthly engine: invested/sold from this month's transactions, start cash
  // chained from the prior month (earliest seeds from Total Cash), savings =
  // netDeployed + ΔCash.
  const txTotals = deriveMonthlyTxTotals(transactions);
  const monthlyRows = deriveMonthlyEngine(monthly, txTotals, accountBalances.totalCashEur);
  const avgMonthlySavings = averageMonthlySavings(monthlyRows);
  const monthlyAverages = deriveMonthlyAverages(monthlyRows);
  const latest = monthlyRows.length > 0 ? monthlyRows[monthlyRows.length - 1] : null;

  // Goal completion forecasts read the trailing-average net savings.
  const goalRows: GoalRow[] = goals.map((goal) => {
    const current = deriveGoalCurrent(goal, accountBalances);
    return { goal, current, derived: deriveGoal(goal, current, avgMonthlySavings) };
  });

  // Aggregate goal progress (target-weighted, EUR) — the Dashboard headline.
  let goalTargetEur = 0;
  let goalCurrentEur = 0;
  for (const row of goalRows) {
    goalTargetEur += toEur(row.goal.targetAmount, row.goal.currency);
    goalCurrentEur += toEur(row.current, row.goal.currency);
  }
  const goalProgressPct = goalTargetEur > 0 ? Math.min(100, (goalCurrentEur / goalTargetEur) * 100) : 0;

  return {
    portfolio,
    accountBalances,
    accountTotals,
    netWorth,
    monthly: { rows: monthlyRows, latest, averages: monthlyAverages, avgMonthlySavings },
    goals: goalRows,
    goalProgressPct,
  };
}
