import type { BaseDoc } from '@/types/common';

/** A named slice with a 0–100 percentage weight. */
export interface WeightedItem {
  name: string;
  weight: number;
}

export type MetadataAssetType = 'stock' | 'etf' | 'crypto' | 'unknown';
export type MetadataSource = 'justetf' | 'yahoo' | 'manual' | 'hardcoded';

/**
 * Unified sector/country/industry exposure for one asset. Stocks use single-item
 * arrays (the company's own country/sector/industry); ETFs use the fund's full
 * weighted breakdown of the underlying holdings; crypto is hardcoded. Every
 * source produces this same shape so all charts consume a uniform structure.
 */
export interface AssetMetadata {
  symbol: string;
  assetType: MetadataAssetType;
  /** Sorted descending by weight. */
  countries: WeightedItem[];
  /** Sorted descending by weight. */
  sectors: WeightedItem[];
  /** Stocks only; empty for ETFs. */
  industries: WeightedItem[];
  /** ISO timestamp of when this was fetched/edited. */
  fetchedAt: string;
  source: MetadataSource;
  /** Set when a scrape returned no usable data. */
  warning?: string;
}

/**
 * Stored metadata doc (cache at `users/{uid}/assetMetadataCache/{symbol}` or a
 * user override at `users/{uid}/assetMetadataOverrides/{symbol}`). Doc id = symbol.
 */
export type AssetMetadataDoc = BaseDoc & AssetMetadata;

/** True when the metadata carries no usable exposure in any dimension. */
export function isEmptyMetadata(meta: AssetMetadata | undefined | null): boolean {
  if (!meta) return true;
  return (
    (meta.countries?.length ?? 0) === 0 &&
    (meta.sectors?.length ?? 0) === 0 &&
    (meta.industries?.length ?? 0) === 0
  );
}
