import type { AssetMetadataDoc } from '@/types/assetMetadata';
import { createCrudService } from '@/services/data/createCrudService';

/** Scraped/derived metadata cache at users/{uid}/assetMetadataCache/{symbol}. */
export const assetMetadataCacheService = createCrudService<AssetMetadataDoc>(
  'users',
  'assetMetadataCache',
);

/** User-edited metadata overrides at users/{uid}/assetMetadataOverrides/{symbol} (take precedence). */
export const assetMetadataOverridesService = createCrudService<AssetMetadataDoc>(
  'users',
  'assetMetadataOverrides',
);
