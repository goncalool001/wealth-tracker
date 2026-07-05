import { useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  assetMetadataCacheService,
  assetMetadataOverridesService,
} from '@/services/firestore/assetMetadataService';
import { queryKeys } from '@/constants/queryKeys';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { hardcodedCryptoMetadata, isHardcodedCrypto } from '@/constants/cryptoMetadata';
import {
  isEmptyMetadata,
  type AssetMetadata,
  type MetadataAssetType,
} from '@/types/assetMetadata';

export interface MetadataHolding {
  symbol: string;
  isin?: string;
  assetType: MetadataAssetType;
  marketValue: number;
}

const DAY = 86_400_000;
const TTL_DAYS: Record<MetadataAssetType, number> = { etf: 30, stock: 7, crypto: 30, unknown: 7 };
/** Cap scraper retries per symbol per session — transient failures get a few goes, then stop. */
const MAX_ATTEMPTS = 3;

/** Cache entries are fresh within their TTL; manual + hardcoded never expire. */
function isFresh(meta: AssetMetadata): boolean {
  if (meta.source === 'manual' || meta.source === 'hardcoded') return true;
  const age = Date.now() - Date.parse(meta.fetchedAt);
  return age >= 0 && age < TTL_DAYS[meta.assetType] * DAY;
}

/** Guards a scraped `/api` body before it's trusted/cached (wrong shape → treat as a failure). */
function isValidMetadata(data: unknown): data is AssetMetadata {
  if (typeof data !== 'object' || data === null) return false;
  const m = data as Record<string, unknown>;
  return (
    Array.isArray(m.countries) && Array.isArray(m.sectors) && Array.isArray(m.industries)
  );
}

export interface UseAssetMetadata {
  metadata: Map<string, AssetMetadata>;
  isLoading: boolean;
  /** Holdings with no usable metadata yet (missing/empty, or an ETF awaiting an ISIN). */
  missing: MetadataHolding[];
}

/**
 * Resolves per-holding exposure metadata: manual override → fresh Firestore cache
 * → hardcoded crypto → scraper endpoint (ETF via ISIN, stock via symbol). Scraper
 * fetches run in parallel and are written back to the cache; in demo mode (no
 * `/api`) they fail gracefully and the holding stays "missing".
 */
export function useAssetMetadata(holdings: MetadataHolding[]): UseAssetMetadata {
  const uid = useCurrentUid();
  const qc = useQueryClient();
  const attempts = useRef<Map<string, number>>(new Map());

  const overridesQuery = useQuery({
    queryKey: queryKeys.assetMetadataOverrides(uid ?? 'anon'),
    queryFn: () => assetMetadataOverridesService.list(uid ?? ''),
    enabled: Boolean(uid),
  });
  const cacheQuery = useQuery({
    queryKey: queryKeys.assetMetadataCache(uid ?? 'anon'),
    queryFn: () => assetMetadataCacheService.list(uid ?? ''),
    enabled: Boolean(uid),
  });

  const overrides = useMemo(
    () => new Map<string, AssetMetadata>((overridesQuery.data ?? []).map((d) => [d.id.toUpperCase(), d])),
    [overridesQuery.data],
  );
  const cache = useMemo(
    () => new Map<string, AssetMetadata>((cacheQuery.data ?? []).map((d) => [d.id.toUpperCase(), d])),
    [cacheQuery.data],
  );

  const { metadata, missing } = useMemo(() => {
    const map = new Map<string, AssetMetadata>();
    const miss: MetadataHolding[] = [];
    for (const holding of holdings) {
      const sym = holding.symbol.toUpperCase();
      const override = overrides.get(sym);
      if (override && !isEmptyMetadata(override)) {
        map.set(sym, override);
        continue;
      }
      const cached = cache.get(sym);
      if (cached && isFresh(cached) && !isEmptyMetadata(cached)) {
        map.set(sym, cached);
        continue;
      }
      if (holding.assetType === 'crypto' || isHardcodedCrypto(sym)) {
        map.set(sym, hardcodedCryptoMetadata(sym));
        continue;
      }
      miss.push(holding);
    }
    return { metadata: map, missing: miss };
  }, [holdings, overrides, cache]);

  useEffect(() => {
    if (!uid) return;
    // ETFs need an ISIN to look up; without one they stay missing (UI prompts).
    // Retry a symbol up to MAX_ATTEMPTS so a transient failure isn't permanent,
    // but a persistently-unreachable endpoint (e.g. demo mode) still stops.
    const toFetch = missing.filter(
      (h) =>
        (attempts.current.get(h.symbol.toUpperCase()) ?? 0) < MAX_ATTEMPTS &&
        (h.assetType !== 'etf' || h.isin),
    );
    if (toFetch.length === 0) return;
    for (const h of toFetch) {
      const key = h.symbol.toUpperCase();
      attempts.current.set(key, (attempts.current.get(key) ?? 0) + 1);
    }

    let cancelled = false;
    void (async () => {
      const results = await Promise.allSettled(
        toFetch.map(async (h) => {
          const url =
            h.assetType === 'etf'
              ? `/api/etf-metadata?isin=${encodeURIComponent(h.isin ?? '')}`
              : `/api/stock-metadata?symbol=${encodeURIComponent(h.symbol)}`;
          const res = await fetch(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data: unknown = await res.json();
          if (!isValidMetadata(data)) throw new Error('malformed metadata');
          return { symbol: h.symbol.toUpperCase(), data };
        }),
      );
      if (cancelled) return;

      let wrote = false;
      for (const result of results) {
        if (result.status === 'fulfilled' && !isEmptyMetadata(result.value.data)) {
          await assetMetadataCacheService.set(uid, result.value.symbol, {
            ...result.value.data,
            symbol: result.value.symbol,
          });
          wrote = true;
        }
      }
      if (wrote) void qc.invalidateQueries({ queryKey: queryKeys.assetMetadataCache(uid) });
    })();

    return () => {
      cancelled = true;
    };
  }, [uid, missing, qc]);

  return {
    metadata,
    isLoading: overridesQuery.isLoading || cacheQuery.isLoading,
    missing,
  };
}
