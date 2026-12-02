import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';
import type { RangePl } from '@/hooks/useWealthHistory';
import { formatSigned } from '@/utils/format';
import { cn } from '@/utils/cn';
import { INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { resolveHoldingAccountId } from '@/services/derive';
import type { Position } from '@/services/calc/portfolio';
import type { Account } from '@/types/account';
import type { ChartRange } from '@/utils/chartRange';
import { hasDistinctName, instrumentName } from '@/utils/instrument';

interface PositionsTableProps {
  positions: Position[];
  /** Investment accounts a holding can be assigned to. */
  accounts: Account[];
  /** Current holding→account map (uppercase symbol → account id). */
  holdingAccountMap: Record<string, string>;
  /** Assign a holding to an account, or null to reset it to the class default. */
  onAssign: (symbol: string, accountId: string | null) => void;
  /** Accounts each holding's trades name (from imports); the select then only routes the rest. */
  accountsBySymbol?: Record<string, { pinned: string[]; unpinned: boolean }>;
  /** The chosen chart range, which the P/L column follows. */
  range: ChartRange;
  /** Each holding's P/L over that range, by symbol. */
  rangePl: Record<string, RangePl>;
  /** The whole portfolio: value, P/L over the range and all-time P/L (the figures above the chart). */
  totals: { valueEur: number; rangePl: RangePl; totalPl: { pl: number; pct: number } };
  /** The holding the line chart focuses on. */
  selected?: string | null;
  /** Clicking a holding's name shows it alone in the line chart. */
  onSelect?: (symbol: string) => void;
}

const plTone = (pl: number) =>
  Math.abs(pl) < 0.005 ? 'text-content-muted' : pl > 0 ? 'text-positive' : 'text-negative';

/** A P/L figure over its percentage, both on the column's right edge (or on one line, `inline`). */
function PlCell({ pl, strong, inline }: { pl: RangePl | undefined; strong?: boolean; inline?: boolean }) {
  const fmt = useFormatters();
  if (!pl) return <span className="text-content-subtle">—</span>;
  if (inline) {
    return (
      <span className={cn('font-medium tabular-nums', plTone(pl.pl))}>
        {formatSigned(pl.pl, (v) => fmt.currency(v))}
        {pl.pct !== null && ` (${formatSigned(pl.pct, (v) => fmt.percent(v))})`}
      </span>
    );
  }
  return (
    <>
      <span className={cn('block tabular-nums', strong && 'font-medium', plTone(pl.pl))}>
        {formatSigned(pl.pl, (v) => fmt.currency(v))}
      </span>
      {pl.pct !== null && (
        <span className={cn('block text-xs tabular-nums', plTone(pl.pl))}>
          {formatSigned(pl.pct, (v) => fmt.percent(v))}
        </span>
      )}
    </>
  );
}

/**
 * Every holding with what it is worth, its share of the portfolio and what it
 * made over the chosen range and in all. Largest first; the last row adds
 * them up to the figures above the chart.
 */
export function PositionsTable({
  positions,
  accounts,
  holdingAccountMap,
  onAssign,
  accountsBySymbol = {},
  range,
  rangePl,
  totals,
  selected = null,
  onSelect,
}: PositionsTableProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();

  const investmentAccounts = accounts.filter((a) => INVESTED_ACCOUNT_TYPES.includes(a.type));
  const nameById = new Map(accounts.map((a) => [a.id, a.name]));
  const sorted = [...positions].sort((a, b) => b.marketValueEur - a.marketValueEur);
  // All time, the range's P/L is the total P/L: one column, not two equal ones.
  const showRange = range !== 'all';
  const th = 'px-4 py-2.5 font-normal';

  return (
    <Card className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 px-5 pb-2 pt-4">
        <h2 className="font-semibold text-content">{t('portfolio.holdings')}</h2>
        <p className="text-xs text-content-subtle">{t('portfolio.holdingsCount', { count: positions.length })}</p>
      </div>
      {/* Phone: one row per holding, its value over what it made in the range. */}
      <ul className="sm:hidden">
        {sorted.map((p) => {
          const picked = selected === p.symbol;
          const ranged = showRange ? rangePl[p.symbol] : { pl: p.plEur, pct: p.plPct };
          return (
            <li key={p.symbol} className="border-t border-border/60">
              <button
                type="button"
                onClick={() => onSelect?.(p.symbol)}
                disabled={!onSelect}
                aria-pressed={picked}
                className={cn(
                  'flex w-full items-start justify-between gap-3 px-5 py-3 text-left transition-colors',
                  picked ? 'bg-surface-2' : 'active:bg-surface-2/40',
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-content">
                    {instrumentName(p.name, p.symbol)}
                  </span>
                  <span className="block text-xs text-content-subtle">
                    {hasDistinctName(p.name, p.symbol) && <span className="mr-2">{p.symbol}</span>}
                    {fmt.percent(p.allocationPct, 1)}
                  </span>
                </span>
                <span className="shrink-0 text-right text-sm">
                  <span className="block font-medium tabular-nums text-content">
                    {fmt.currency(p.marketValueEur)}
                  </span>
                  <span className="block text-xs">
                    <PlCell pl={ranged} inline />
                    {showRange && (
                      <span className="text-content-subtle"> {t(`charts.ranges.${range}`)}</span>
                    )}
                  </span>
                  {showRange && (
                    <span className="block text-xs text-content-subtle">
                      {t('portfolio.totalShort')}{' '}
                      <PlCell pl={{ pl: p.plEur, pct: p.plPct }} inline />
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
        <li className="flex items-start justify-between gap-3 border-t border-border/60 px-5 py-3 text-sm">
          <span className="font-medium text-content">{t('portfolio.table.total')}</span>
          <span className="text-right">
            <span className="block font-medium tabular-nums text-content">{fmt.currency(totals.valueEur)}</span>
            <span className="block text-xs">
              <PlCell pl={showRange ? totals.rangePl : totals.totalPl} inline />
            </span>
          </span>
        </li>
      </ul>

      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-content-subtle">
              <th className={cn(th, 'pl-5')}>{t('portfolio.table.asset')}</th>
              <th className={cn(th, 'text-right')}>{t('portfolio.table.quantity')}</th>
              <th className={cn(th, 'text-right')}>{t('portfolio.table.price')}</th>
              <th className={cn(th, 'text-right')}>{t('portfolio.table.value')}</th>
              {showRange && (
                <th className={cn(th, 'text-right text-content')}>
                  {t('portfolio.periodPl', { period: t(`charts.ranges.${range}`) })}
                </th>
              )}
              <th className={cn(th, 'text-right')}>{t('portfolio.totalPl')}</th>
              <th className={cn(th, 'pr-5')}>{t('portfolio.table.account')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => {
              const explicit = holdingAccountMap[p.symbol.toUpperCase()];
              const selectValue =
                explicit && investmentAccounts.some((a) => a.id === explicit) ? explicit : '';
              const resolvedId = resolveHoldingAccountId(
                p.symbol,
                p.assetType,
                accounts,
                holdingAccountMap,
              );
              const autoName = resolvedId ? nameById.get(resolvedId) : undefined;
              const split = accountsBySymbol[p.symbol.toUpperCase()];
              const pinnedNames = (split?.pinned ?? []).flatMap((id) => nameById.get(id) ?? []);
              const showSelect = !split || split.unpinned || pinnedNames.length === 0;
              const picked = selected === p.symbol;
              return (
                <tr
                  key={p.symbol}
                  className={cn(
                    'border-b border-border/60 align-top transition-colors',
                    picked ? 'bg-surface-2' : 'hover:bg-surface-2/40',
                  )}
                >
                  <td className="py-3 pl-5 pr-4">
                    <button
                      type="button"
                      onClick={() => onSelect?.(p.symbol)}
                      disabled={!onSelect}
                      aria-pressed={picked}
                      title={t('charts.showAlone')}
                      className="group block max-w-[18rem] text-left disabled:cursor-default"
                    >
                      <span className="block truncate font-medium text-content group-enabled:group-hover:underline">
                        {instrumentName(p.name, p.symbol)}
                      </span>
                      <span className="block text-xs text-content-subtle">
                        {hasDistinctName(p.name, p.symbol) && <span className="mr-2">{p.symbol}</span>}
                        {t(`assetTypes.${p.assetType}`)}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-content-muted">
                    {fmt.number(p.quantity, 4)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span className="block text-content">{fmt.currency(p.currentPriceEur)}</span>
                    <span className="block text-xs text-content-subtle">
                      {t('portfolio.table.avg', { value: fmt.currency(p.avgCostEur) })}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span className="block font-medium text-content">{fmt.currency(p.marketValueEur)}</span>
                    <span className="block text-xs text-content-subtle">{fmt.percent(p.allocationPct, 1)}</span>
                  </td>
                  {showRange && (
                    <td className="px-4 py-3 text-right">
                      <PlCell pl={rangePl[p.symbol]} strong />
                    </td>
                  )}
                  <td className="px-4 py-3 text-right">
                    <PlCell pl={{ pl: p.plEur, pct: p.plPct }} strong={!showRange} />
                  </td>
                  <td className="py-3 pl-4 pr-5">
                    {pinnedNames.length > 0 && (
                      <div className={cn('text-content-muted', showSelect && 'mb-1.5')}>
                        {pinnedNames.join(', ')}
                      </div>
                    )}
                    {showSelect && (
                      <select
                        aria-label={t('portfolio.table.accountFor', { name: instrumentName(p.name, p.symbol) })}
                        value={selectValue}
                        onChange={(e) => onAssign(p.symbol, e.target.value || null)}
                        className="h-8 w-full min-w-[140px] cursor-pointer rounded-md border border-transparent bg-transparent px-2 text-sm text-content-muted transition hover:border-border hover:text-content focus:border-border focus:text-content focus:outline-none [&>option]:bg-surface [&>option]:text-content"
                      >
                        <option value="">
                          {autoName
                            ? t('portfolio.account.autoNamed', {
                                name: autoName,
                              })
                            : t('portfolio.account.auto')}
                        </option>
                        {investmentAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="text-content">
              <th scope="row" className="py-3 pl-5 pr-4 text-left font-medium">
                {t('portfolio.table.total')}
              </th>
              <td />
              <td />
              <td className="px-4 py-3 text-right font-medium tabular-nums">{fmt.currency(totals.valueEur)}</td>
              {showRange && (
                <td className="px-4 py-3 text-right">
                  <PlCell pl={totals.rangePl} strong />
                </td>
              )}
              <td className="px-4 py-3 text-right">
                <PlCell pl={totals.totalPl} strong={!showRange} />
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
