import type { AssetType } from '@/constants/finance';

/** Index into the chart theme's neutral ramp: ETFs take the one hue, the rest ink and greys. */
export const ASSET_TYPE_RAMP_INDEX: Record<AssetType, number> = {
  etf: 0,
  stock: 1,
  crypto: 2,
  cash: 3,
};
