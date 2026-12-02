import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';
import { formatSigned } from '@/utils/format';
import { cn } from '@/utils/cn';
import { INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { resolveHoldingAccountId } from '@/services/derive';
import type { Position } from '@/services/calc/portfolio';
import type { Account } from '@/types/account';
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
}

export function PositionsTable({
  positions,
  accounts,
  holdingAccountMap,
  onAssign,
  accountsBySymbol = {},
}: PositionsTableProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();

  const investmentAccounts = accounts.filter((a) => INVESTED_ACCOUNT_TYPES.includes(a.type));
  const nameById = new Map(accounts.map((a) => [a.id, a.name]));

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h3 className="font-semibold text-content">{t('portfolio.holdings')}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs font-normal text-content-subtle">
              <th className="px-5 py-3 font-semibold">{t('portfolio.table.asset')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.quantity')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.avgCost')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.price')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.value')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.pl')}</th>
              <th className="px-5 py-3 font-semibold">{t('portfolio.table.account')}</th>
            </tr>
          </thead>
          <tbody>
            {positions.map((p) => {
              const positive = p.plEur >= 0;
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
              return (
                <tr key={p.symbol} className="border-b border-border/60 last:border-0">
                  <td className="px-5 py-3">
                    <div className="max-w-[16rem] truncate font-semibold text-content" title={p.name}>
                      {instrumentName(p.name, p.symbol)}
                    </div>
                    <div className="text-xs text-content-muted">
                      {hasDistinctName(p.name, p.symbol) && <span className="mr-2">{p.symbol}</span>}
                      {t(`assetTypes.${p.assetType}`)}
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-content">
                    {fmt.number(p.quantity, 4)}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-content-muted">
                    {fmt.currency(p.avgCostEur)}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-content-muted">
                    {fmt.currency(p.currentPriceEur)}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-content">
                    {fmt.currency(p.marketValueEur)}
                  </td>
                  <td
                    className={cn(
                      'px-5 py-3 text-right tabular-nums font-medium',
                      positive ? 'text-positive' : 'text-negative',
                    )}
                  >
                    <div>{formatSigned(p.plEur, (v) => fmt.currency(v))}</div>
                    <div className="text-xs">{formatSigned(p.plPct, (v) => fmt.percent(v))}</div>
                  </td>
                  <td className="px-5 py-3">
                    {pinnedNames.length > 0 && (
                      <div className={cn('text-content', showSelect && 'mb-1.5')}>
                        {pinnedNames.join(', ')}
                      </div>
                    )}
                    {showSelect && (
                      <select
                        aria-label={t('portfolio.table.account')}
                        value={selectValue}
                        onChange={(e) => onAssign(p.symbol, e.target.value || null)}
                        className="input-base h-9 w-full min-w-[150px] cursor-pointer py-0 text-sm"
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
        </table>
      </div>
    </Card>
  );
}
