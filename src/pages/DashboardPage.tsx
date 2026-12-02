import { useMemo } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { NetWorthLead, type LeadRow, type NetWorthChange } from '@/components/dashboard/NetWorthLead';
import { GoalsOverview } from '@/components/dashboard/GoalsOverview';
import { CashFlowCard, type TradeMonth } from '@/components/dashboard/CashFlowCard';
import { PortfolioOverview } from '@/components/dashboard/PortfolioOverview';
import {
  intradayLine,
  useIntradayHistories,
  useNetWorthHistory,
  usePortfolioHistory,
  usePortfolioLine,
} from '@/hooks/useWealthHistory';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useTransactions } from '@/hooks/useTransactions';
import { useFormatters } from '@/hooks/useFormatters';
import { useUiStore } from '@/store/uiStore';
import { ROUTES } from '@/constants/routes';
import { holdingPeriodPl, periodPl } from '@/services/calc/history';
import { capitalRepaidByMonth } from '@/services/calc/loan';
import { deriveMonthlyTxTotals } from '@/services/derive/monthlyEngine';
import { toEur } from '@/utils/fx';
import { addMonths, currentMonth, todayIso } from '@/utils/date';
import { formatSigned } from '@/utils/format';
import { pctChange } from '@/utils/trend';
import { pointsInRange, rangeBaseline, rangeStart } from '@/utils/chartRange';

/**
 * The overview of every other page, answering four questions in order: what
 * am I worth and where is it heading (with what it's made of), am I on track
 * for my goals, where does my money go each month, and what do I own.
 */
export function DashboardPage() {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { finance, isLoading: loading } = useDerivedFinance();
  const history = useNetWorthHistory();
  const portfolioHistory = usePortfolioHistory();
  const { data: transactions } = useTransactions();
  const range = useUiStore((s) => s.chartRange);
  const line = usePortfolioLine();
  const intraday = useIntradayHistories(range === '1d');
  const today = todayIso();

  const { netWorth, goals, loans } = finance;
  const summary = finance.portfolio.summary;
  const monthlyRows = finance.monthly.rows;

  const netWorthPoints = useMemo(
    () => history.points.map((p) => ({ date: p.date, value: p.netWorth })),
    [history.points],
  );

  // Net worth's change over the chosen range: live value against the value on
  // the range's first day (or the first day there is history for).
  const baseline = rangeBaseline(netWorthPoints, range, today);
  const change: NetWorthChange | null =
    baseline && baseline.date < today
      ? {
          amount: netWorth.netWorthEur - baseline.value,
          pct: pctChange(netWorth.netWorthEur, baseline.value),
        }
      : null;
  // 1D follows the day every five minutes, once trading has begun: the
  // portfolio moves, cash and debt hold still.
  const netWorthInRange = useMemo(() => {
    if (range === '1d') {
      const offset = netWorth.netWorthEur - summary.totalValueEur;
      const day = intradayLine(finance.portfolio.positions, intraday, today);
      if (day.length >= 2) return day.map((p) => ({ date: p.date, value: p.value + offset }));
    }
    return pointsInRange(netWorthPoints, range, today);
  }, [netWorthPoints, range, today, intraday, netWorth.netWorthEur, summary.totalValueEur, finance.portfolio.positions]);

  // Every month from the first trade (at least six) to this one, newest first,
  // known without a Monthly entry: net invested from trades and capital repaid
  // from the loan schedules.
  const tradeMonths = useMemo<TradeMonth[]>(() => {
    const txTotals = deriveMonthlyTxTotals(transactions ?? []);
    const repaid = loans.map((row) => ({
      byMonth: capitalRepaidByMonth(row.summary.history, today),
      currency: row.account.currency,
    }));
    const thisMonth = currentMonth();
    const firstTrade = (transactions ?? []).reduce<string | null>(
      (min, tx) => (min === null || tx.date < min ? tx.date : min),
      null,
    );
    const firstMonth = firstTrade ? firstTrade.slice(0, 7) : thisMonth;
    const months: TradeMonth[] = [];
    for (let back = 0; back < 600; back += 1) {
      const month = addMonths(`${thisMonth}-01`, -back).slice(0, 7);
      if (back >= 6 && month < firstMonth) break;
      const tx = txTotals[month];
      months.push({
        month,
        investedEur: tx ? tx.buysEur - tx.sellsEur : 0,
        debtRepaidEur: repaid.reduce((sum, r) => sum + toEur(r.byMonth.get(month) ?? 0, r.currency), 0),
      });
    }
    return months;
  }, [transactions, loans, today]);

  const isEmpty =
    !loading && netWorth.netWorthEur === 0 && goals.length === 0 && monthlyRows.length === 0;
  if (isEmpty) {
    return (
      <div className="animate-slide-up">
        <PageHeader title={t('pages.dashboard.title')} />
        <EmptyState
          icon={LayoutDashboard}
          title={t('dashboard.empty')}
          description={t('dashboard.emptyBody')}
        />
      </div>
    );
  }

  // The balance sheet beside net worth, each line with the one fact that matters.
  const investedPl =
    range === 'all'
      ? { pl: summary.totalPlEur, pct: summary.totalPlPct }
      : periodPl(portfolioHistory.points, rangeStart(range, today));
  // Each holding's P/L over the same range (all time = its own total P/L).
  const holdingPl: Record<string, { pl: number; pct: number | null } | null> = {};
  for (const p of finance.portfolio.positions) {
    holdingPl[p.symbol] =
      range === 'all'
        ? { pl: p.plEur, pct: p.plPct }
        : holdingPeriodPl(
            transactions ?? [],
            p.symbol,
            portfolioHistory.histories,
            today,
            rangeStart(range, today),
            p.marketValueEur,
          );
  }
  const avgSpending = finance.monthly.averages.expensesEur;
  const runwayMonths = avgSpending > 0 ? netWorth.cashEur / avgSpending : null;
  const nextPayment = loans
    .map((row) => (row.summary.next ? { step: row.summary.next, currency: row.account.currency } : null))
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.step.date.localeCompare(b.step.date))[0];

  const rows: LeadRow[] = [
    {
      label: t('dashboard.investments'),
      value: fmt.currency(netWorth.investmentsEur),
      hint: investedPl
        ? `${formatSigned(investedPl.pl, (v) => fmt.currency(v, 'EUR', { maximumFractionDigits: 0 }))} ${t(`charts.period.${range}`)}`
        : undefined,
      to: ROUTES.portfolio,
    },
    {
      label: t('dashboard.cash'),
      value: fmt.currency(netWorth.cashEur),
      hint:
        runwayMonths !== null ? t('dashboard.cashRunway', { months: fmt.number(runwayMonths, 1) }) : undefined,
      to: ROUTES.accounts,
    },
    ...(loans.length > 0
      ? [
          {
            label: t('dashboard.debt'),
            value: `−${fmt.currency(netWorth.debtEur)}`,
            hint: nextPayment
              ? t('dashboard.nextPayment', {
                  amount: fmt.currency(nextPayment.step.payment, nextPayment.currency),
                  date: fmt.date(nextPayment.step.date),
                })
              : t('dashboard.debtHint', { count: loans.length }),
            to: ROUTES.accounts,
          },
        ]
      : []),
  ];

  return (
    <div className="animate-slide-up space-y-6">
      <PageHeader title={t('pages.dashboard.title')} />

      <NetWorthLead
        netWorthEur={netWorth.netWorthEur}
        change={change}
        points={netWorthInRange}
        cashAssumedBefore={range === '1d' ? null : history.cashAssumedBefore}
        loading={loading}
        rows={rows}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <GoalsOverview goals={goals} />
        <CashFlowCard rows={monthlyRows} tradeMonths={tradeMonths} hasLoans={loans.length > 0} />
      </div>

      {finance.portfolio.positions.length > 0 && (
        <PortfolioOverview line={line} positions={finance.portfolio.positions} holdingPl={holdingPl} />
      )}
    </div>
  );
}
