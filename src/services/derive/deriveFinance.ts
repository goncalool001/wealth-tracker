import { derivePortfolio } from '@/services/calc/portfolio';
import {
  averageMonthlyContribution,
  deriveMonthlyRates,
  sortByMonth,
} from '@/services/calc/monthly';
import { deriveGoal } from '@/services/calc/goals';
import {
  deriveAccountBalances,
  investedReconciles,
} from '@/services/derive/deriveAccountBalances';
import { deriveGoalCurrent } from '@/services/derive/deriveGoalCurrent';
import type {
  DeriveFinanceInput,
  DerivedFinance,
  GoalRow,
  MonthlyRow,
} from '@/services/derive/types';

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
  const accountBalances = deriveAccountBalances(portfolio.positions, accounts, holdingAccountMap);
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

  const entries = sortByMonth(monthly);
  const avgMonthlyContribution = averageMonthlyContribution(monthly);
  const rows: MonthlyRow[] = entries.map((entry) => ({
    entry,
    rates: deriveMonthlyRates(entry),
  }));
  const latest = rows.length > 0 ? rows[rows.length - 1] : null;

  const goalRows: GoalRow[] = goals.map((goal) => {
    const current = deriveGoalCurrent(goal, accountBalances);
    return { goal, current, derived: deriveGoal(goal, current, avgMonthlyContribution) };
  });

  return {
    portfolio,
    accountBalances,
    accountTotals,
    netWorth,
    monthly: { entries, rows, latest, avgMonthlyContribution },
    goals: goalRows,
  };
}
