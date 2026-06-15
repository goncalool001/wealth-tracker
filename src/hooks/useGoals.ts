import { goalsService } from '@/services/firestore/goalsService';
import { queryKeys } from '@/constants/queryKeys';
import { createEntityHooks } from '@/hooks/createEntityHooks';
import type { Goal } from '@/types/goal';

const hooks = createEntityHooks<Goal>(goalsService, queryKeys.goals);

export const useGoals = hooks.useList;
export const useCreateGoal = hooks.useCreate;
export const useUpdateGoal = hooks.useUpdate;
export const useDeleteGoal = hooks.useRemove;
