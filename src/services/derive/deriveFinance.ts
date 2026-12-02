import { fromEur, toEur } from '@/utils/fx';
import { todayIso } from '@/utils/date';
import { deriveGoalPace } from '@/services/derive/goalPace';
import { capitalRepaidByMonth, instalmentToClearBy, summariseLoan } from '@/services/calc/loan';
import { LIABILITY_ACCOUNT_TYPES } from '@/constants/finance';
import { hasCashRecordBy, monthEnd, totalCashOn } from '@/services/calc/cashBalances';
import { addDays } from '@/utils/date';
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
import type { DeriveFinanceInput, DerivedFinance, GoalRow, LoanRow } from '@/services/derive/types';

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
  const today = todayIso();

  // Loans: each one's schedule gives today's balance and the capital repaid per
  // month (which counts as saving in Monthly Finance).
  const loans: LoanRow[] = [];
  const loanOwed: Record<string, number> = {};
  const debtRepaidByMonth: Record<string, number> = {};
  for (const account of accounts) {
    if (!LIABILITY_ACCOUNT_TYPES.includes(account.type) || !account.loan) continue;
    const start = { balance: account.balance, terms: account.loan };
    const summary = summariseLoan(start, today);
    loans.push({ account, start, summary });
    loanOwed[account.id] = summary.balance;
    for (const [month, capital] of capitalRepaidByMonth(summary.history, today)) {
      debtRepaidByMonth[month] = (debtRepaidByMonth[month] ?? 0) + toEur(capital, account.currency);
    }
  }

  // Investment-account balances are derived read-only from the portfolio; cash
  // accounts keep their manual balance. Total Invested therefore equals the
  // total portfolio value by construction (see the reconciliation guard below).
  const accountBalances = deriveAccountBalances(
    portfolio.positions,
    accounts,
    holdingAccountMap,
    transactions,
    loanOwed,
  );
  const { totalCashEur, totalInvestedEur, totalDebtEur } = accountBalances;
  const accountTotals = {
    totalCashEur,
    totalInvestedEur,
    totalDebtEur,
    totalEur: totalCashEur + totalInvestedEur - totalDebtEur,
  };
  const netWorth = {
    cashEur: totalCashEur,
    investmentsEur: totalInvestedEur,
    debtEur: totalDebtEur,
    netWorthEur: totalCashEur + totalInvestedEur - totalDebtEur,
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
  // Months set to follow the accounts take their end cash from the recorded
  // balances on their last day (today for the current month), so updating a
  // balance updates the month.
  const resolvedMonthly = monthly.map((entry) => {
    if (!entry.endCashFromAccounts) return entry;
    const end = monthEnd(entry.month);
    const cashEur = totalCashOn(accounts, end < today ? end : today);
    return { ...entry, endCash: fromEur(cashEur, entry.currency), needsEndBalance: false };
  });
  // The earliest month starts from the cash recorded the day before it, when
  // the history goes back that far; otherwise from today's Total Cash.
  const firstMonth = resolvedMonthly.reduce<string | null>(
    (min, e) => (min === null || e.month < min ? e.month : min),
    null,
  );
  const dayBefore = firstMonth ? addDays(`${firstMonth}-01`, -1) : null;
  const seedCashEur =
    dayBefore && hasCashRecordBy(accounts, dayBefore)
      ? totalCashOn(accounts, dayBefore)
      : accountBalances.totalCashEur;
  const monthlyRows = deriveMonthlyEngine(resolvedMonthly, txTotals, seedCashEur, debtRepaidByMonth);
  const avgMonthlySavings = averageMonthlySavings(monthlyRows);
  const monthlyAverages = deriveMonthlyAverages(monthlyRows);
  const latest = monthlyRows.length > 0 ? monthlyRows[monthlyRows.length - 1] : null;

  // Goal forecasts read each goal's own pace: the median monthly amount put into
  // its linked investment accounts, or the average monthly savings otherwise.
  const goalRows: GoalRow[] = goals.map((goal) => {
    if (goal.kind === 'payoff') {
      // Progress is what has been repaid since the goal was set; the forecast
      // is the loan schedule's own payoff date.
      const loan = loans.find((row) => row.account.id === goal.loanAccountId) ?? null;
      const inGoalCurrency = (amount: number) =>
        loan ? fromEur(toEur(amount, loan.account.currency), goal.currency) : 0;
      const owed = loan ? inGoalCurrency(loan.summary.balance) : goal.targetAmount;
      const current = Math.min(goal.targetAmount, Math.max(0, goal.targetAmount - owed));
      let requiredMonthly: number | null = null;
      if (loan && goal.targetDate) {
        const instalment = instalmentToClearBy(loan.start, loan.summary, goal.targetDate);
        requiredMonthly = instalment === null ? null : inGoalCurrency(instalment);
      }
      const derived = deriveGoal(goal, current, 0, {
        payoff: {
          payoffDate: loan?.summary.payoffDate ?? null,
          requiredMonthly,
          scheduled: loan?.summary.scheduled ?? true,
        },
      });
      return { goal, current, pace: null, loan, derived };
    }
    const current = deriveGoalCurrent(goal, accountBalances);
    const pace = deriveGoalPace(goal, transactions, accounts, holdingAccountMap, avgMonthlySavings, today);
    const monthly = pace ? fromEur(pace.monthlyEur, goal.currency) : 0;
    const derived = deriveGoal(goal, current, monthly, { annualReturnPct: goal.annualReturnPct });
    return { goal, current, pace, loan: null, derived };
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
    loans,
  };
}
