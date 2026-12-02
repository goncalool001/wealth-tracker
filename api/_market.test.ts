import { describe, expect, it } from 'vitest';
import {
  historyFromYahooChart,
  intradayFromYahooChart,
  pickIsinMatch,
  quoteFromYahooChart,
} from './_market.js';

const chart = (meta: Record<string, unknown>) => ({
  chart: { result: [{ meta }], error: null },
});

describe('quoteFromYahooChart', () => {
  it('reads price, currency, name and the change vs the previous close', () => {
    const quote = quoteFromYahooChart(
      chart({
        regularMarketPrice: 110,
        chartPreviousClose: 100,
        currency: 'EUR',
        longName: 'Vanguard FTSE All-World UCITS ETF',
      }),
      'vwce.de',
    );
    expect(quote).toEqual({
      symbol: 'VWCE.DE',
      name: 'Vanguard FTSE All-World UCITS ETF',
      price: 110,
      currency: 'EUR',
      changePercent: 10,
    });
  });

  it('falls back to shortName, the symbol, and a zero change when fields are missing', () => {
    expect(quoteFromYahooChart(chart({ regularMarketPrice: 5, shortName: 'ASML' }), 'ASML.AS')).toMatchObject({
      name: 'ASML',
      currency: 'USD',
      changePercent: 0,
    });
    expect(quoteFromYahooChart(chart({ regularMarketPrice: 5 }), 'xyz')?.name).toBe('XYZ');
  });

  it('returns null for an unknown symbol or an unusable price', () => {
    expect(quoteFromYahooChart({ chart: { result: null, error: { code: 'Not Found' } } }, 'NOPE')).toBeNull();
    expect(quoteFromYahooChart(chart({ regularMarketPrice: 0 }), 'X')).toBeNull();
    expect(quoteFromYahooChart(null, 'X')).toBeNull();
  });
});

describe('pickIsinMatch', () => {
  const q = (symbol: string, longname: string | null = null, quoteType = 'ETF') => ({
    symbol,
    longname,
    quoteType,
  });

  it('prefers a euro listing and skips Yahoo placeholder rows named after the ISIN', () => {
    expect(
      pickIsinMatch({
        quotes: [
          q('VWRA.L', 'Vanguard FTSE All-World'),
          q('IE00BK5BQT80.SG', null, 'MUTUALFUND'),
          q('VWCE.DE', 'Vanguard FTSE All-World Acc'),
        ],
      }),
    ).toEqual({ symbol: 'VWCE.DE', name: 'Vanguard FTSE All-World Acc' });
  });

  it('takes a US listing without a suffix and returns null when nothing usable', () => {
    expect(pickIsinMatch({ quotes: [q('AAPL', 'Apple Inc.', 'EQUITY')] })).toEqual({
      symbol: 'AAPL',
      name: 'Apple Inc.',
    });
    expect(pickIsinMatch({ quotes: [q('IE00BK5BQT80.SG', null, 'MUTUALFUND')] })).toBeNull();
    expect(pickIsinMatch(null)).toBeNull();
  });
});

describe('historyFromYahooChart', () => {
  const chartOf = (meta: Record<string, unknown>, timestamp: unknown[], close: unknown[]) => ({
    chart: { result: [{ meta, timestamp, indicators: { quote: [{ close }] } }], error: null },
  });

  it('dates closes by the exchange day and drops gaps', () => {
    // 1746169200 = 2025-05-02 07:00 UTC = 09:00 Berlin.
    const h = historyFromYahooChart(
      chartOf({ currency: 'EUR', gmtoffset: 7200 }, [1746169200, 1746428400, 1746514800], [124.14, null, 125]),
      'vwce.de',
    );
    expect(h).toEqual({ symbol: 'VWCE.DE', currency: 'EUR', points: [['2025-05-02', 124.14], ['2025-05-06', 125]] });
  });

  it('turns London pence into pounds and rejects empty responses', () => {
    const h = historyFromYahooChart(chartOf({ currency: 'GBp', gmtoffset: 0 }, [1746169200], [512]), 'VOD.L');
    expect(h?.currency).toBe('GBP');
    expect(h?.points[0]?.[1]).toBeCloseTo(5.12);
    expect(historyFromYahooChart({ chart: { result: null, error: { code: 'Not Found' } } }, 'X')).toBeNull();
  });
});

describe('intradayFromYahooChart', () => {
  it('reads five-minute prices and the previous close', () => {
    const json = {
      chart: {
        result: [
          {
            meta: { currency: 'EUR', chartPreviousClose: 140.5 },
            timestamp: [1764662400, 1764662700, 1764663000],
            indicators: { quote: [{ close: [141, null, 141.2] }] },
          },
        ],
      },
    };
    expect(intradayFromYahooChart(json, 'vwce.de')).toEqual({
      symbol: 'VWCE.DE',
      currency: 'EUR',
      previousClose: 140.5,
      points: [
        [1764662400000, 141],
        [1764663000000, 141.2],
      ],
    });
  });

  it('is null without prices', () => {
    expect(intradayFromYahooChart({ chart: { result: [{ meta: {} }] } }, 'X')).toBeNull();
  });
});
