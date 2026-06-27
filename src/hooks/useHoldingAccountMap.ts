import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { holdingAccountMapService } from '@/services/firestore/settingsService';
import { queryKeys } from '@/constants/queryKeys';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { HOLDING_ACCOUNT_MAP_ID, type HoldingAccountMapDoc } from '@/types/settings';

export interface UseHoldingAccountMap {
  /** Current symbol (uppercase) → account id map. Empty until loaded. */
  map: Record<string, string>;
  isLoading: boolean;
  /** Assign a holding to an account, or pass null to reset it to the class default. */
  setMapping: (symbol: string, accountId: string | null) => void;
  isSaving: boolean;
}

interface SetMappingArgs {
  symbol: string;
  accountId: string | null;
}

/** Reads and updates the per-user holding→account map (one settings document). */
export function useHoldingAccountMap(): UseHoldingAccountMap {
  const uid = useCurrentUid();
  const qc = useQueryClient();
  const key = queryKeys.holdingAccountMap(uid ?? 'anon');

  const requireUid = (): string => {
    if (!uid) throw new Error('No authenticated user');
    return uid;
  };

  const query = useQuery({
    queryKey: key,
    queryFn: () => holdingAccountMapService.get(requireUid(), HOLDING_ACCOUNT_MAP_ID),
    enabled: Boolean(uid),
  });

  const map = useMemo(() => query.data?.map ?? {}, [query.data]);

  const applyChange = (current: Record<string, string>, args: SetMappingArgs) => {
    const next = { ...current };
    const sym = args.symbol.toUpperCase();
    if (args.accountId) next[sym] = args.accountId;
    else delete next[sym];
    return next;
  };

  const mutation = useMutation({
    mutationFn: (args: SetMappingArgs) => {
      const current = qc.getQueryData<HoldingAccountMapDoc | null>(key);
      return holdingAccountMapService.set(requireUid(), HOLDING_ACCOUNT_MAP_ID, {
        map: applyChange(current?.map ?? {}, args),
      });
    },
    onMutate: async (args): Promise<{ prev: HoldingAccountMapDoc | null | undefined }> => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<HoldingAccountMapDoc | null>(key);
      const now = Date.now();
      const optimistic: HoldingAccountMapDoc = {
        id: HOLDING_ACCOUNT_MAP_ID,
        map: applyChange(prev?.map ?? {}, args),
        createdAt: prev?.createdAt ?? now,
        updatedAt: now,
      };
      qc.setQueryData<HoldingAccountMapDoc | null>(key, optimistic);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx) qc.setQueryData(key, ctx.prev);
    },
    onSettled: () => {
      if (uid) void qc.invalidateQueries({ queryKey: key });
    },
  });

  return {
    map,
    isLoading: query.isLoading,
    setMapping: (symbol, accountId) => mutation.mutate({ symbol, accountId }),
    isSaving: mutation.isPending,
  };
}
