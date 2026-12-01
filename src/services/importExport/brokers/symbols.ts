/**
 * XTB writes exchange suffixes its own way (MEUD.FR, VOD.UK, AAPL.US); prices
 * come from Yahoo, which uses MEUD.PA, VOD.L and plain AAPL.
 */
const XTB_TO_YAHOO_SUFFIX: Record<string, string> = {
  DE: 'DE',
  FR: 'PA',
  UK: 'L',
  NL: 'AS',
  IT: 'MI',
  ES: 'MC',
  PT: 'LS',
  BE: 'BR',
  CH: 'SW',
  PL: 'WA',
  SE: 'ST',
  DK: 'CO',
  NO: 'OL',
  FI: 'HE',
  AT: 'VI',
  IE: 'IR',
  US: '',
};

export function xtbTickerToSymbol(ticker: string): string {
  const upper = ticker.trim().toUpperCase();
  const dot = upper.lastIndexOf('.');
  if (dot <= 0) return upper;
  const base = upper.slice(0, dot);
  const suffix = XTB_TO_YAHOO_SUFFIX[upper.slice(dot + 1)];
  if (suffix === undefined) return upper;
  return suffix ? `${base}.${suffix}` : base;
}

/**
 * ISINs of widely held funds and Trade Republic's crypto codes, with the
 * listing the app prices them on. Used when an export gives only one of the two.
 */
const KNOWN: readonly (readonly [isin: string, symbol: string])[] = [
  ['IE00BK5BQT80', 'VWCE.DE'],
  ['IE00B3RBWM25', 'VWRL.AS'],
  ['IE00BFMXXD54', 'VUAA.DE'],
  ['IE00B5BMR087', 'SXR8.DE'],
  ['IE00B4L5Y983', 'EUNL.DE'],
  ['IE00BKM4GZ66', 'IS3N.DE'],
  ['IE00BP3QZB59', 'IS3S.DE'],
  ['IE00B5L8K969', 'CEBL.DE'],
  ['LU0908500753', 'MEUD.PA'],
  ['XF000BTC0017', 'BTC'],
  ['XF000ETH0019', 'ETH'],
];

const SYMBOL_BY_ISIN = new Map(KNOWN.map(([isin, symbol]) => [isin, symbol]));
const ISIN_BY_SYMBOL = new Map(KNOWN.map(([isin, symbol]) => [symbol, isin]));

export const knownSymbolForIsin = (isin: string): string | undefined =>
  SYMBOL_BY_ISIN.get(isin.trim().toUpperCase());

export const knownIsinForSymbol = (symbol: string): string | undefined =>
  ISIN_BY_SYMBOL.get(symbol.trim().toUpperCase());

export const isIsin = (value: string): boolean =>
  /^[A-Z]{2}[A-Z0-9]{9}\d$/.test(value.trim().toUpperCase());
