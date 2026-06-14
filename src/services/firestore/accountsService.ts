import type { Account } from '@/types/account';
import { createCrudService } from '@/services/data/createCrudService';

/** CRUD for accounts/{uid}/items. */
export const accountsService = createCrudService<Account>('accounts');
