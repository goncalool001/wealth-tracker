import type { BaseDoc } from '@/types/common';

/** Document id of the holding→account map inside the users/{uid}/settings subcollection. */
export const HOLDING_ACCOUNT_MAP_ID = 'holdingAccountMap';

/**
 * Per-user map of holding symbol (uppercase) → investment account id, stored at
 * `users/{uid}/settings/holdingAccountMap`. Symbols absent from the map default
 * by asset class to the user's primary Broker (stocks/ETFs) or primary Crypto
 * account. This is the only new user input introduced by the derivation layer,
 * and it is optional.
 */
export interface HoldingAccountMapDoc extends BaseDoc {
  map: Record<string, string>;
}
