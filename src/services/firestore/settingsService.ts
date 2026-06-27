import type { HoldingAccountMapDoc } from '@/types/settings';
import { createCrudService } from '@/services/data/createCrudService';

/**
 * CRUD for the per-user settings subcollection (`users/{uid}/settings`). The
 * holding→account map lives at the `holdingAccountMap` document id, written
 * idempotently via `set(uid, HOLDING_ACCOUNT_MAP_ID, data)`.
 */
export const holdingAccountMapService = createCrudService<HoldingAccountMapDoc>('users', 'settings');
