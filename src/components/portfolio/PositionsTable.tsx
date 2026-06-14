import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';
import { formatSigned } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { Position } from '@/services/calc/portfolio';

interface PositionsTableProps {
  positions: Position[];
}

export function PositionsTable({ positions }: PositionsTableProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h3 className="font-semibold text-content">{t('portfolio.holdings')}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-content-subtle">
              <th className="px-5 py-3 font-semibold">{t('portfolio.table.asset')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.quantity')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.avgCost')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.price')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.value')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.pl')}</th>
              <th className="px-5 py-3 text-right font-semibold">{t('portfolio.table.allocation')}</th>
            </tr>
          </thead>
          <tbody>
            {positions.map((p) => {
              const positive = p.plEur >= 0;
              return (
                <tr key={p.symbol} className="border-b border-border/60 last:border-0">
                  <td className="px-5 py-3">
                    <div className="font-semibold text-content">{p.symbol}</div>
                    <div className="text-xs text-content-muted">{t(`assetTypes.${p.assetType}`)}</div>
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
                  <td className="px-5 py-3 text-right tabular-nums text-content-muted">
                    {fmt.percent(p.allocationPct)}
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
