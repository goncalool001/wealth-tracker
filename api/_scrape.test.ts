import { describe, expect, it } from 'vitest';
import { parseJustEtfTable, parseYahooProfile, sortByWeight } from './_scrape.js';

const justEtfRow = (dim: string, name: string, pct: string) => `
  <tr data-testid="etf-holdings_${dim}_row">
    <td data-testid="tl_etf-holdings_${dim}_value_name">${name}</td>
    <td><div class="right ws">
      <span data-testid="tl_etf-holdings_${dim}_value_percentage">${pct}</span>
      <div class="progress-pill__bar" style="width:${pct};"></div>
    </div></td>
  </tr>`;

const justEtfPage = `
  <p>The app is available in the following countries: Germany, Italy, France.</p>
  <h3>Countries</h3>
  <table>${justEtfRow('countries', 'United States', '60.35%')}${justEtfRow('countries', 'Côte d&#39;Ivoire', '1,5%')}${justEtfRow('countries', 'Other', '38.15%')}</table>
  <h3>Sectors</h3>
  <table>${justEtfRow('sectors', 'Technology', '35.26%')}${justEtfRow('sectors', 'Consumer Staples &amp; Retail', '4.1%')}</table>`;

describe('parseJustEtfTable', () => {
  it('reads each table by its data-testid, not by heading text elsewhere on the page', () => {
    expect(parseJustEtfTable(justEtfPage, 'countries').map((r) => r.name)).toEqual([
      'United States',
      "Côte d'Ivoire",
      'Other',
    ]);
    expect(parseJustEtfTable(justEtfPage, 'sectors')).toEqual([
      { name: 'Technology', weight: 35.26 },
      { name: 'Consumer Staples & Retail', weight: 4.1 },
    ]);
  });

  it('accepts a comma decimal separator', () => {
    expect(parseJustEtfTable(justEtfPage, 'countries')[1].weight).toBe(1.5);
  });

  it('skips rows without a percentage and returns [] when the table is absent', () => {
    const broken = `<tr data-testid="etf-holdings_countries_row"><td data-testid="tl_etf-holdings_countries_value_name">Japan</td></tr>`;
    expect(parseJustEtfTable(broken, 'countries')).toEqual([]);
    expect(parseJustEtfTable('<html>no holdings</html>', 'sectors')).toEqual([]);
  });
});

describe('sortByWeight', () => {
  it('sorts heaviest first and keeps "Other" last', () => {
    const sorted = sortByWeight([
      { name: 'Japan', weight: 5 },
      { name: 'Other', weight: 30 },
      { name: 'United States', weight: 60 },
    ]);
    expect(sorted.map((r) => r.name)).toEqual(['United States', 'Japan', 'Other']);
  });
});

const yahooScript = (url: string, assetProfile: Record<string, unknown>) => {
  const inner = JSON.stringify({ quoteSummary: { result: [{ assetProfile }] } });
  const outer = JSON.stringify({ status: 200, headers: {}, body: inner });
  return `<script type="application/json" data-sveltekit-fetched data-url="${url}" data-ttl="1">${outer}</script>`;
};
const QS_URL =
  'https://query1.finance.yahoo.com/v10/finance/quoteSummary/X?formatted=true&amp;modules=assetProfile%2Cprice';

describe('parseYahooProfile', () => {
  it('reads the double-encoded quoteSummary JSON, preferring display values', () => {
    const html = `<script>window.x = {"sector":"Decoy"}</script>${yahooScript(QS_URL, {
      country: 'United States',
      sector: 'technology-key',
      sectorDisp: 'Technology',
      industryDisp: 'Banks — "Diversified"',
    })}`;
    expect(parseYahooProfile(html)).toEqual({
      country: 'United States',
      sector: 'Technology',
      industry: 'Banks — "Diversified"',
    });
  });

  it('falls back to raw sector/industry when display values are missing', () => {
    const html = yahooScript(QS_URL, { country: 'Japan', sector: 'Industrials', industry: 'Auto' });
    expect(parseYahooProfile(html)).toEqual({ country: 'Japan', sector: 'Industrials', industry: 'Auto' });
  });

  it('ignores other fetch caches and malformed blocks, returning null when none match', () => {
    const otherFetch = yahooScript('https://query1.finance.yahoo.com/v7/finance/spark?symbols=X', {
      sector: 'Wrong',
    });
    const malformed = `<script type="application/json" data-sveltekit-fetched data-url="${QS_URL}">{not json</script>`;
    expect(parseYahooProfile(otherFetch + malformed)).toBeNull();
  });
});
