import { describe, expect, it } from 'vitest';
import { intradayValue, localMinute, type IntradayHistory } from '@/services/calc/intraday';

const at = (time: string) => new Date(`2026-12-02T${time}:00`).getTime();
const since = new Date('2026-12-02T00:00:00').getTime();
const eur = (amount: number) => amount;

const etf: IntradayHistory = {
  symbol: 'VWCE.DE',
  currency: 'EUR',
  previousClose: 100,
  points: [
    [at('09:00'), 101],
    [at('09:05'), 102],
  ],
};
const btc: IntradayHistory = {
  symbol: 'BTC',
  currency: 'EUR',
  previousClose: 50_000,
  points: [
    [at('08:55'), 50_100],
    [at('09:05'), 50_200],
  ],
};

describe('intradayValue', () => {
  it('adds each holding at its latest price, its previous close before its first', () => {
    const line = intradayValue(
      [
        { symbol: 'VWCE.DE', quantity: 10, liveValueEur: 1020 },
        { symbol: 'BTC', quantity: 0.01, liveValueEur: 502 },
      ],
      new Map([
        ['VWCE.DE', etf],
        ['BTC', btc],
      ]),
      eur,
      since,
    );
    expect(line.map((p) => [p.date.slice(11), p.value])).toEqual([
      ['08:55', 1000 + 501],
      ['09:00', 1010 + 501],
      ['09:05', 1020 + 502],
    ]);
  });

  it("counts a session that ended before today at its last price, not the day before's close", () => {
    const friday: IntradayHistory = {
      ...etf,
      previousClose: 90,
      points: [[at('09:00') - 86_400_000, 95]],
    };
    const line = intradayValue(
      [
        { symbol: 'VWCE.DE', quantity: 10, liveValueEur: 950 },
        { symbol: 'BTC', quantity: 0.01, liveValueEur: 502 },
      ],
      new Map([
        ['VWCE.DE', friday],
        ['BTC', btc],
      ]),
      eur,
      since,
    );
    expect(line[0].value).toBe(950 + 501);
  });

  it('keeps a holding without intraday prices at its live value', () => {
    const line = intradayValue(
      [
        { symbol: 'VWCE.DE', quantity: 10, liveValueEur: 1020 },
        { symbol: 'XYZ', quantity: 3, liveValueEur: 300 },
      ],
      new Map([['VWCE.DE', etf]]),
      eur,
      since,
    );
    expect(line.map((p) => p.value)).toEqual([1310, 1320]);
  });

  it('is empty before anything has traded today', () => {
    expect(
      intradayValue(
        [{ symbol: 'VWCE.DE', quantity: 1, liveValueEur: 100 }],
        new Map([['VWCE.DE', etf]]),
        eur,
        at('10:00'),
      ),
    ).toEqual([]);
  });

  it('writes times as local minutes', () => {
    expect(localMinute(at('09:05'))).toBe('2026-12-02T09:05');
  });
});
