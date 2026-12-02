// Pure portfolio/cash math for the serverless cron. Self-contained — no `@/`
// path alias and no `import.meta.env` — so it runs in the Vercel Node runtime.
// Mirrors the app's pure logic in src/services/calc/portfolio.ts + the cash side
// of services/derive/deriveAccountBalances.ts; keep the two in sync.

const RATES_TO_EUR: Record<string, number> = {
  EUR: 1,
  USD: 0.92,
  GBP: 1.17,
  CHF: 1.04,
  JPY: 0.0061,
  CAD: 0.68,
  AUD: 0.61,
  BRL: 0.16,
};

export const toEur = (amount: number, currency: string): number =>
  amount * (RATES_TO_EUR[currency] ?? 1);

const INVESTED_ACCOUNT_TYPES = ['broker', 'crypto'];
const LIABILITY_ACCOUNT_TYPES = ['loan'];
const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface TxLike {
  symbol: string;
  assetType: string;
  side: string;
  quantity: number;
  price: number;
  currency: string;
  fees?: number;
}

export interface AccountLike {
  type: string;
  balance: number;
  currency: string;
}

export interface Quote {
  price: number;
  currency: string;
}

export interface PortfolioTotals {
  marketValue: number;
  totalCost: number;
  pl: number;
}

/** Average-cost market value + cost basis (EUR) from buy/sell transactions + current prices. */
export function computePortfolioTotals(
  transactions: TxLike[],
  prices: Map<string, Quote>,
): PortfolioTotals {
  interface Group {
    buyQty: number;
    buyCostEur: number;
    sellQty: number;
    assetType: string;
    currency: string;
  }
  const groups = new Map<string, Group>();
  for (const tx of transactions) {
    // 'cash'-type holdings belong to cash accounts, not the portfolio — skip them
    // so they aren't counted in both marketValue and account cash.
    if (tx.assetType === 'cash' || !tx.symbol) continue;
    const key = tx.symbol.toUpperCase();
    const g: Group = groups.get(key) ?? {
      buyQty: 0,
      buyCostEur: 0,
      sellQty: 0,
      assetType: tx.assetType,
      currency: tx.currency,
    };
    if (tx.side === 'buy') {
      g.buyQty += tx.quantity;
      g.buyCostEur += toEur(tx.quantity * tx.price + (tx.fees ?? 0), tx.currency);
    } else {
      g.sellQty += tx.quantity;
    }
    g.assetType = tx.assetType;
    g.currency = tx.currency;
    groups.set(key, g);
  }

  let marketValue = 0;
  let totalCost = 0;
  for (const [symbol, g] of groups) {
    const qty = g.buyQty - g.sellQty;
    if (qty <= 1e-9) continue;
    const avgCostEur = g.buyQty > 0 ? g.buyCostEur / g.buyQty : 0;
    totalCost += avgCostEur * qty;
    const quote = prices.get(symbol);
    const priceEur = quote ? toEur(quote.price, quote.currency) : avgCostEur;
    marketValue += priceEur * qty;
  }

  return {
    marketValue: round2(marketValue),
    totalCost: round2(totalCost),
    pl: round2(marketValue - totalCost),
  };
}

/** Σ balances of cash/bank/savings accounts (EUR). */
export function computeCashEur(accounts: AccountLike[]): number {
  const sum = accounts
    .filter((a) => !INVESTED_ACCOUNT_TYPES.includes(a.type) && !LIABILITY_ACCOUNT_TYPES.includes(a.type))
    .reduce((acc, a) => acc + toEur(a.balance, a.currency), 0);
  return round2(sum);
}

/**
 * Σ owed on loan accounts (EUR). Uses each loan's stated balance; the app
 * itself runs the full schedule, and its on-open snapshot overwrites this one.
 */
export function computeDebtEur(accounts: AccountLike[]): number {
  const sum = accounts
    .filter((a) => LIABILITY_ACCOUNT_TYPES.includes(a.type))
    .reduce((acc, a) => acc + toEur(a.balance, a.currency), 0);
  return round2(sum);
}
