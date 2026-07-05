import { describe, expect, it } from 'vitest';
import { aggregatePortfolioExposure } from '@/services/derive/aggregateExposure';
import type { AssetMetadata } from '@/types/assetMetadata';

const stock = (symbol: string, country: string, sector: string, industry: string): AssetMetadata => ({
  symbol,
  assetType: 'stock',
  countries: [{ name: country, weight: 100 }],
  sectors: [{ name: sector, weight: 100 }],
  industries: [{ name: industry, weight: 100 }],
  fetchedAt: '2026-01-01T00:00:00.000Z',
  source: 'yahoo',
});

describe('aggregatePortfolioExposure', () => {
  it('(1) two stocks — weights by market value', () => {
    const map = new Map<string, AssetMetadata>([
      ['AAPL', stock('AAPL', 'United States', 'Technology', 'Consumer Electronics')],
      ['SAP', stock('SAP', 'Germany', 'Technology', 'Software')],
    ]);
    const exposure = aggregatePortfolioExposure(
      [
        { symbol: 'AAPL', marketValue: 7500 },
        { symbol: 'SAP', marketValue: 2500 },
      ],
      map,
    );
    expect(exposure.countries).toEqual([
      { name: 'United States', weight: 75 },
      { name: 'Germany', weight: 25 },
    ]);
    // Both are Technology → 100% in one bucket.
    expect(exposure.sectors).toEqual([{ name: 'Technology', weight: 100 }]);
    expect(exposure.industries).toEqual([
      { name: 'Consumer Electronics', weight: 75 },
      { name: 'Software', weight: 25 },
    ]);
  });

  it('(2) one ETF + one stock — ETF breakdown scaled by holding weight', () => {
    const etf: AssetMetadata = {
      symbol: 'VWCE',
      assetType: 'etf',
      countries: [
        { name: 'United States', weight: 60 },
        { name: 'Japan', weight: 40 },
      ],
      sectors: [{ name: 'Technology', weight: 100 }],
      industries: [],
      fetchedAt: '2026-01-01T00:00:00.000Z',
      source: 'justetf',
    };
    const map = new Map<string, AssetMetadata>([
      ['VWCE', etf],
      ['AAPL', stock('AAPL', 'United States', 'Technology', 'Consumer Electronics')],
    ]);
    // 50/50 split: ETF (US 60 / JP 40) + stock (US 100).
    const exposure = aggregatePortfolioExposure(
      [
        { symbol: 'VWCE', marketValue: 5000 },
        { symbol: 'AAPL', marketValue: 5000 },
      ],
      map,
    );
    // US = 0.5*60 + 0.5*100 = 80; JP = 0.5*40 = 20.
    expect(exposure.countries).toEqual([
      { name: 'United States', weight: 80 },
      { name: 'Japan', weight: 20 },
    ]);
    // Industries: only the stock has them → 50%.
    expect(exposure.industries).toEqual([{ name: 'Consumer Electronics', weight: 50 }]);
  });

  it('(3) ETF with partial metadata + a holding with none — missing holdings excluded', () => {
    const partialEtf: AssetMetadata = {
      symbol: 'IWDA',
      assetType: 'etf',
      countries: [{ name: 'United States', weight: 70 }], // only one country known
      sectors: [],
      industries: [],
      fetchedAt: '2026-01-01T00:00:00.000Z',
      source: 'justetf',
    };
    const map = new Map<string, AssetMetadata>([['IWDA', partialEtf]]);
    // BTC has no metadata in the map → excluded from aggregation.
    const exposure = aggregatePortfolioExposure(
      [
        { symbol: 'IWDA', marketValue: 6000 },
        { symbol: 'BTC', marketValue: 4000 },
      ],
      map,
    );
    // Only IWDA contributes: US = 0.6 * 70 = 42 (the rest of its weight is unknown).
    expect(exposure.countries).toEqual([{ name: 'United States', weight: 42 }]);
    expect(exposure.sectors).toEqual([]);
    expect(exposure.industries).toEqual([]);
  });

  it('matches a lowercase/mixed-case holding symbol against the uppercase-keyed map', () => {
    const map = new Map<string, AssetMetadata>([
      ['AAPL', stock('AAPL', 'United States', 'Technology', 'Consumer Electronics')],
    ]);
    const exposure = aggregatePortfolioExposure([{ symbol: 'aapl', marketValue: 1000 }], map);
    expect(exposure.countries).toEqual([{ name: 'United States', weight: 100 }]);
  });

  it('returns empty for zero total value', () => {
    expect(aggregatePortfolioExposure([{ symbol: 'X', marketValue: 0 }], new Map())).toEqual({
      countries: [],
      sectors: [],
      industries: [],
    });
  });
});
