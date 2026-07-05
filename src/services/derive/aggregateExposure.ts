import { round2 } from '@/utils/round';
import type { AssetMetadata, WeightedItem } from '@/types/assetMetadata';

export interface ExposureHolding {
  symbol: string;
  marketValue: number;
}

export interface PortfolioExposure {
  countries: WeightedItem[];
  sectors: WeightedItem[];
  industries: WeightedItem[];
}

type Dimension = 'countries' | 'sectors' | 'industries';
const DIMENSIONS: Dimension[] = ['countries', 'sectors', 'industries'];

const sorted = (acc: Map<string, number>): WeightedItem[] =>
  [...acc.entries()]
    .map(([name, weight]) => ({ name, weight: round2(weight) }))
    .sort((a, b) => b.weight - a.weight);

/**
 * Aggregates each holding's country/sector/industry weights, scaled by that
 * holding's market-value weight in the portfolio. A holding's contribution to a
 * bucket is `(marketValue / total) × entry.weight`, so a single-country stock at
 * 10% of the portfolio adds 10% to that country, while an ETF that is 44% US at
 * 20% of the portfolio adds 8.8% to US. Holdings with no metadata are skipped
 * (their portfolio weight simply isn't represented). Results are 0–100 percentages.
 */
export function aggregatePortfolioExposure(
  holdings: ExposureHolding[],
  metadataMap: Map<string, AssetMetadata>,
): PortfolioExposure {
  const total = holdings.reduce((sum, h) => sum + h.marketValue, 0);
  if (total <= 0) return { countries: [], sectors: [], industries: [] };

  const acc: Record<Dimension, Map<string, number>> = {
    countries: new Map(),
    sectors: new Map(),
    industries: new Map(),
  };

  for (const holding of holdings) {
    const meta = metadataMap.get(holding.symbol.toUpperCase());
    if (!meta) continue;
    const portfolioWeight = holding.marketValue / total;
    for (const dim of DIMENSIONS) {
      for (const item of meta[dim]) {
        const contribution = portfolioWeight * item.weight;
        acc[dim].set(item.name, (acc[dim].get(item.name) ?? 0) + contribution);
      }
    }
  }

  return {
    countries: sorted(acc.countries),
    sectors: sorted(acc.sectors),
    industries: sorted(acc.industries),
  };
}

export interface Contributor {
  symbol: string;
  /** Raw contribution to the bucket as a 0–100 portfolio percentage (rounded at display). */
  weight: number;
}

export type ContributorMap = Record<Dimension, Map<string, Contributor[]>>;

/**
 * For each dimension and bucket name, the holdings contributing to it, sorted by
 * contribution descending — powers the "top contributing holdings" tooltips.
 * Contributions are merged per symbol (so a symbol appears once per bucket even
 * with duplicate metadata rows) and kept unrounded so they reconcile with the
 * bucket total; callers round for display.
 */
export function exposureContributors(
  holdings: ExposureHolding[],
  metadataMap: Map<string, AssetMetadata>,
): ContributorMap {
  const total = holdings.reduce((sum, h) => sum + h.marketValue, 0);
  const out: ContributorMap = { countries: new Map(), sectors: new Map(), industries: new Map() };
  if (total <= 0) return out;

  // dimension → bucket name → (symbol → summed contribution)
  const acc: Record<Dimension, Map<string, Map<string, number>>> = {
    countries: new Map(),
    sectors: new Map(),
    industries: new Map(),
  };

  for (const holding of holdings) {
    const meta = metadataMap.get(holding.symbol.toUpperCase());
    if (!meta) continue;
    const symbol = holding.symbol.toUpperCase();
    const portfolioWeight = holding.marketValue / total;
    for (const dim of DIMENSIONS) {
      for (const item of meta[dim]) {
        const bucket = acc[dim].get(item.name) ?? new Map<string, number>();
        bucket.set(symbol, (bucket.get(symbol) ?? 0) + portfolioWeight * item.weight);
        acc[dim].set(item.name, bucket);
      }
    }
  }

  for (const dim of DIMENSIONS) {
    for (const [name, symbolMap] of acc[dim]) {
      out[dim].set(
        name,
        [...symbolMap.entries()]
          .map(([symbol, weight]) => ({ symbol, weight }))
          .sort((a, b) => b.weight - a.weight),
      );
    }
  }
  return out;
}
