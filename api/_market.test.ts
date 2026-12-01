import { describe, expect, it } from 'vitest';
import { pickIsinMatch, quoteFromYahooChart } from './_market.js';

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
