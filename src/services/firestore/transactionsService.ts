import type { Transaction } from '@/types/transaction';
import { createCrudService } from '@/services/data/createCrudService';

/** CRUD for transactions/{uid}/items. Positions are derived from these, never stored. */
export const transactionsService = createCrudService<Transaction>('transactions');
