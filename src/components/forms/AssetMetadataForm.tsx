import { useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/common/Button';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { assetMetadataOverridesService } from '@/services/firestore/assetMetadataService';
import { queryKeys } from '@/constants/queryKeys';
import { toast } from '@/store/toastStore';
import { cn } from '@/utils/cn';
import type {
  AssetMetadata,
  MetadataAssetType,
  WeightedItem,
} from '@/types/assetMetadata';

interface AssetMetadataFormProps {
  symbol: string;
  assetType: MetadataAssetType;
  initial?: AssetMetadata;
  onSaved: () => void;
  onCancel: () => void;
}

type Dim = 'countries' | 'sectors' | 'industries';
const DIMS: Dim[] = ['countries', 'sectors', 'industries'];

type Rows = Record<Dim, WeightedItem[]>;

const cleanRows = (rows: WeightedItem[]): WeightedItem[] =>
  rows
    .map((r) => ({ name: r.name.trim(), weight: Number(r.weight) || 0 }))
    .filter((r) => r.name !== '' && r.weight > 0)
    .sort((a, b) => b.weight - a.weight);

export function AssetMetadataForm({
  symbol,
  assetType,
  initial,
  onSaved,
  onCancel,
}: AssetMetadataFormProps) {
  const { t } = useTranslation();
  const uid = useCurrentUid();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);

  const [rows, setRows] = useState<Rows>({
    countries: initial?.countries.length ? [...initial.countries] : [{ name: '', weight: 0 }],
    sectors: initial?.sectors.length ? [...initial.sectors] : [{ name: '', weight: 0 }],
    industries: initial?.industries.length ? [...initial.industries] : [{ name: '', weight: 0 }],
  });

  const setRow = (dim: Dim, i: number, patch: Partial<WeightedItem>) =>
    setRows((prev) => ({
      ...prev,
      [dim]: prev[dim].map((r, idx) => (idx === i ? { ...r, ...patch } : r)),
    }));
  const addRow = (dim: Dim) =>
    setRows((prev) => ({ ...prev, [dim]: [...prev[dim], { name: '', weight: 0 }] }));
  const removeRow = (dim: Dim, i: number) =>
    setRows((prev) => ({ ...prev, [dim]: prev[dim].filter((_, idx) => idx !== i) }));

  const sum = (dim: Dim) => rows[dim].reduce((s, r) => s + (Number(r.weight) || 0), 0);
  const overweight = DIMS.some((d) => sum(d) > 100.001);
  // An override must carry at least one real row — an empty one would silently
  // fall through to scraped/cached data, contradicting "override always wins".
  const hasContent = DIMS.some((d) => cleanRows(rows[d]).length > 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!uid || overweight || !hasContent) return;
    const metadata: AssetMetadata = {
      symbol: symbol.toUpperCase(),
      assetType,
      countries: cleanRows(rows.countries),
      sectors: cleanRows(rows.sectors),
      industries: cleanRows(rows.industries),
      fetchedAt: new Date().toISOString(),
      source: 'manual',
    };
    setSaving(true);
    try {
      await assetMetadataOverridesService.set(uid, symbol.toUpperCase(), metadata);
      void qc.invalidateQueries({ queryKey: queryKeys.assetMetadataOverrides(uid) });
      toast.success(t('breakdown.metadataSaved'));
      onSaved();
    } catch {
      toast.error(t('breakdown.metadataError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <p className="text-sm text-content-muted">{t('breakdown.editHint', { symbol })}</p>

      {DIMS.map((dim) => (
        <div key={dim} className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-content">{t(`breakdown.dim.${dim}`)}</span>
            <span className={cn('text-xs', sum(dim) > 100.001 ? 'text-negative' : 'text-content-subtle')}>
              {sum(dim).toFixed(1)}%
            </span>
          </div>
          {rows[dim].map((row, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className="input-base flex-1"
                placeholder={t('breakdown.namePlaceholder')}
                value={row.name}
                onChange={(e) => setRow(dim, i, { name: e.target.value })}
              />
              <input
                className="input-base w-24"
                type="number"
                inputMode="decimal"
                step="0.1"
                placeholder="%"
                value={row.weight === 0 ? '' : String(row.weight)}
                onChange={(e) => setRow(dim, i, { weight: Number(e.target.value) })}
              />
              <button
                type="button"
                onClick={() => removeRow(dim, i)}
                aria-label={t('common.delete')}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-content-muted transition hover:bg-negative/10 hover:text-negative"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addRow(dim)}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary transition hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> {t('breakdown.addRow')}
          </button>
        </div>
      ))}

      {overweight && <p className="text-xs font-medium text-negative">{t('breakdown.overweight')}</p>}

      <div className="flex items-center justify-end gap-3 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={saving} disabled={overweight || !hasContent}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
