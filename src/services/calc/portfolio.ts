import { ASSET_TYPES, type AssetType } from '@/constants/finance';
import { toEur } from '@/utils/fx';
import type { Transaction } from '@/types/transaction';
import type { PriceQuote } from '@/types/market';

export interface Position {
  symbol: string;
  name: string;
  assetType: AssetType;
  /** Currency of the current price. */
  currency: string;
  quantity: number;
  /** Average cost per unit, in EUR. */
  avgCostEur: number;
  /** Current price per unit, in its native currency. */
  currentPrice: number;
  /** Current price per unit, in EUR. */
  currentPriceEur: number;
  marketValueEur: number;
  costBasisEur: number;
  plEur: number;
  plPct: number;
  allocationPct: number;
}

export interface PortfolioSummary {
  totalValueEur: number;
  totalCostEur: number;
  totalPlEur: number;
  totalPlPct: number;
  /** Market value (EUR) per asset type. */
  allocationByType: Record<AssetType, number>;
}

export interface DerivedPortfolio {
  positions: Position[];
  summary: PortfolioSummary;
}

interface SymbolAccumulator {
  name: string;
  assetType: AssetType;
  buyQty: number;
  buyCostEur: number;
  sellQty: number;
  currency: string;
}

const EPS = 1e-9;

const emptyAllocation = (): Record<AssetType, number> =>
  ASSET_TYPES.reduce(
    (acc, type) => ({ ...acc, [type]: 0 }),
    {} as Record<AssetType, number>,
  );

/**
 * Derives held positions and a portfolio summary from raw buy/sell transactions.
 * Positions are never stored — everything (quantity, average cost, market value,
 * P/L, allocation) is computed here at read time. Average-cost method.
 */
export function derivePortfolio(
  transactions: Transaction[],
  prices: Map<string, PriceQuote>,
): DerivedPortfolio {
  const groups = new Map<string, SymbolAccumulator>();

  for (const tx of transactions) {
    const key = tx.symbol.toUpperCase();
    const group = groups.get(key) ?? {
      name: tx.name,
      assetType: tx.assetType,
      buyQty: 0,
      buyCostEur: 0,
      sellQty: 0,
      currency: tx.currency,
    };
    group.name = tx.name || group.name;
    group.assetType = tx.assetType;
    group.currency = tx.currency;

    if (tx.side === 'buy') {
      group.buyQty += tx.quantity;
      group.buyCostEur += toEur(tx.quantity * tx.price + (tx.fees ?? 0), tx.currency);
    } else {
      group.sellQty += tx.quantity;
    }
    groups.set(key, group);
  }

  const positions: Position[] = [];

  for (const [symbol, group] of groups) {
    const quantity = group.buyQty - group.sellQty;
    if (quantity <= EPS) continue;

    const avgCostEur = group.buyQty > 0 ? group.buyCostEur / group.buyQty : 0;
    const costBasisEur = avgCostEur * quantity;

    let currentPrice: number;
    let currency: string;
    if (group.assetType === 'cash') {
      currentPrice = 1;
      currency = group.currency;
    } else {
      const quote = prices.get(symbol);
      if (quote) {
        currentPrice = quote.price;
        currency = quote.currency;
      } else {
        // No price available yet: fall back to cost so P/L reads as zero.
        currentPrice = avgCostEur;
        currency = 'EUR';
      }
    }

    const currentPriceEur = toEur(currentPrice, currency);
    const marketValueEur = currentPriceEur * quantity;
    const plEur = marketValueEur - costBasisEur;
    const plPct = costBasisEur > EPS ? (plEur / costBasisEur) * 100 : 0;

    positions.push({
      symbol,
      name: group.name,
      assetType: group.assetType,
      currency,
      quantity,
      avgCostEur,
      currentPrice,
      currentPriceEur,
      marketValueEur,
      costBasisEur,
      plEur,
      plPct,
      allocationPct: 0,
    });
  }

  const totalValueEur = positions.reduce((sum, p) => sum + p.marketValueEur, 0);
  const totalCostEur = positions.reduce((sum, p) => sum + p.costBasisEur, 0);

  const allocationByType = emptyAllocation();
  for (const position of positions) {
    position.allocationPct =
      totalValueEur > EPS ? (position.marketValueEur / totalValueEur) * 100 : 0;
    allocationByType[position.assetType] += position.marketValueEur;
  }

  positions.sort((a, b) => b.marketValueEur - a.marketValueEur);

  const totalPlEur = totalValueEur - totalCostEur;
  const totalPlPct = totalCostEur > EPS ? (totalPlEur / totalCostEur) * 100 : 0;

  return {
    positions,
    summary: { totalValueEur, totalCostEur, totalPlEur, totalPlPct, allocationByType },
  };
}
