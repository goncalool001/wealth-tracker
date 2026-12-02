import { useMemo, useState } from 'react';
import { AlertTriangle, Loader2, Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChartCard } from '@/components/charts/ChartCard';
import { SectorDonut } from '@/components/charts/SectorDonut';
import { IndustryBar } from '@/components/charts/IndustryBar';
import { CountryBreakdown } from '@/components/charts/CountryBreakdown';
import { Modal } from '@/components/common/Modal';
import { Skeleton } from '@/components/common/Skeleton';
import { AssetMetadataForm } from '@/components/forms/AssetMetadataForm';
import { useAssetMetadata, type MetadataHolding } from '@/hooks/useAssetMetadata';
import {
  aggregatePortfolioExposure,
  exposureContributors,
} from '@/services/derive/aggregateExposure';
import { useFormatters } from '@/hooks/useFormatters';

interface PortfolioBreakdownProps {
  holdings: MetadataHolding[];
}

/** Share of the portfolio (%) industries must describe before they get a chart. */
const MIN_INDUSTRY_COVERAGE = 50;

export function PortfolioBreakdown({ holdings }: PortfolioBreakdownProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { metadata, isLoading, missing, pending } = useAssetMetadata(holdings);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<MetadataHolding | null>(null);

  const exposure = useMemo(
    () => aggregatePortfolioExposure(holdings, metadata),
    [holdings, metadata],
  );
  const contributors = useMemo(() => exposureContributors(holdings, metadata), [holdings, metadata]);

  const total = holdings.reduce((s, h) => s + h.marketValue, 0);
  // Industries are the finer split inside a sector (Semiconductors inside
  // Technology). Fund data only lists sectors, so industries come from single
  // stocks and crypto alone: shown only when they describe most of the portfolio.
  const industryCoverage = exposure.industries.reduce((s, i) => s + i.weight, 0);
  const showIndustries = industryCoverage >= MIN_INDUSTRY_COVERAGE;
  const lookingUp =
    missing.length > 0 && missing.every((h) => pending.has(h.symbol.toUpperCase()));
  const missingWeight = total > 0 ? (missing.reduce((s, h) => s + h.marketValue, 0) / total) * 100 : 0;

  const openEditor = (holding?: MetadataHolding) => {
    setEditing(holding ?? null);
    setEditorOpen(true);
  };
  const closeEditor = () => {
    setEditorOpen(false);
    setEditing(null);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Skeleton className="h-[360px] rounded-2xl" />
        <Skeleton className="h-[360px] rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {lookingUp && (
        <p className="flex items-center gap-2 text-sm text-content-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {t('breakdown.lookingUp', { count: missing.length })}
        </p>
      )}

      {missing.length > 0 && !lookingUp && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm">
          <span className="flex items-center gap-2 text-content">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning" aria-hidden />
            {t('breakdown.coverage', {
              count: missing.length,
              weight: missingWeight.toFixed(0),
            })}
          </span>
          <button
            type="button"
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 font-medium text-primary transition hover:underline"
          >
            <Pencil className="h-3.5 w-3.5" /> {t('breakdown.editManually')}
          </button>
        </div>
      )}

      {showIndustries ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard title={t('breakdown.sectors')}>
            <SectorDonut sectors={exposure.sectors} contributors={contributors.sectors} />
          </ChartCard>
          <ChartCard title={t('breakdown.industries')}>
            <IndustryBar industries={exposure.industries} />
          </ChartCard>
        </div>
      ) : (
        <ChartCard title={t('breakdown.sectors')}>
          <SectorDonut sectors={exposure.sectors} contributors={contributors.sectors} />
        </ChartCard>
      )}

      <ChartCard title={t('breakdown.geography')}>
        <CountryBreakdown countries={exposure.countries} contributors={contributors.countries} />
      </ChartCard>

      <Modal
        open={editorOpen}
        onClose={closeEditor}
        title={editing ? t('breakdown.editTitle', { symbol: editing.symbol }) : t('breakdown.pickTitle')}
      >
        {editing ? (
          <AssetMetadataForm
            symbol={editing.symbol}
            assetType={editing.assetType}
            initial={metadata.get(editing.symbol.toUpperCase())}
            onSaved={closeEditor}
            onCancel={closeEditor}
          />
        ) : (
          <ul className="space-y-2">
            {missing.map((h) => (
              <li key={h.symbol}>
                <button
                  type="button"
                  onClick={() => setEditing(h)}
                  className="flex w-full items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-left transition hover:border-content-subtle/40"
                >
                  <span className="font-medium text-content">{h.symbol}</span>
                  <span className="flex gap-3 text-xs text-content-muted">
                    <span>{fmt.currency(h.marketValue)}</span>
                    <span>{h.assetType === 'etf' && !h.isin ? t('breakdown.needsIsin') : t('breakdown.edit')}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
