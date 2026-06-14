import type { AssetType } from '@/constants/finance';

/** Index into the chart palette so each asset type keeps a consistent colour. */
export const ASSET_TYPE_PALETTE_INDEX: Record<AssetType, number> = {
  stock: 0,
  etf: 1,
  crypto: 3,
  cash: 4,
};
