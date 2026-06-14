import { transactionsService } from '@/services/firestore/transactionsService';
import { queryKeys } from '@/constants/queryKeys';
import { createEntityHooks } from '@/hooks/createEntityHooks';
import type { Transaction } from '@/types/transaction';

const hooks = createEntityHooks<Transaction>(transactionsService, queryKeys.transactions);

export const useTransactions = hooks.useList;
export const useCreateTransaction = hooks.useCreate;
export const useUpdateTransaction = hooks.useUpdate;
export const useDeleteTransaction = hooks.useRemove;
