import { derivePortfolio } from '@/services/calc/portfolio';
import { deriveAccountTotals } from '@/services/calc/accountTotals';
import { deriveNetWorth } from '@/services/calc/netWorth';
import {
  averageMonthlyContribution,
  deriveMonthlyRates,
  sortByMonth,
} from '@/services/calc/monthly';
import { deriveGoal } from '@/services/calc/goals';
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
  const { accounts, transactions, prices, goals, monthly } = input;

  const portfolio = derivePortfolio(transactions, prices);
  const accountTotals = deriveAccountTotals(accounts);
  const netWorth = deriveNetWorth(accountTotals, portfolio.summary);

  const entries = sortByMonth(monthly);
  const avgMonthlyContribution = averageMonthlyContribution(monthly);
  const rows: MonthlyRow[] = entries.map((entry) => ({
    entry,
    rates: deriveMonthlyRates(entry),
  }));
  const latest = rows.length > 0 ? rows[rows.length - 1] : null;

  const goalRows: GoalRow[] = goals.map((goal) => ({
    goal,
    derived: deriveGoal(goal, avgMonthlyContribution),
  }));

  return {
    portfolio,
    accountTotals,
    netWorth,
    monthly: { entries, rows, latest, avgMonthlyContribution },
    goals: goalRows,
  };
}
