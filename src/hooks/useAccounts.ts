import { accountsService } from '@/services/firestore/accountsService';
import { queryKeys } from '@/constants/queryKeys';
import { createEntityHooks } from '@/hooks/createEntityHooks';
import type { Account } from '@/types/account';

const hooks = createEntityHooks<Account>(accountsService, queryKeys.accounts);

export const useAccounts = hooks.useList;
export const useCreateAccount = hooks.useCreate;
export const useUpdateAccount = hooks.useUpdate;
export const useDeleteAccount = hooks.useRemove;
