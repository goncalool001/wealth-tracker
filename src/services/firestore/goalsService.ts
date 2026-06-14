import type { Goal } from '@/types/goal';
import { createCrudService } from '@/services/data/createCrudService';

/** CRUD for goals/{uid}/items. */
export const goalsService = createCrudService<Goal>('goals');
