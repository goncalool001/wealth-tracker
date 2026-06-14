/** A current price quote for a symbol, in the symbol's own trading currency. */
export interface PriceQuote {
  symbol: string;
  price: number;
  currency: string;
  /** Day change as a percentage (e.g. 1.4 = +1.4%). */
  changePercent: number;
}

/** Richer asset metadata, used when looking up a symbol while adding a trade. */
export interface AssetData extends PriceQuote {
  name: string;
}
