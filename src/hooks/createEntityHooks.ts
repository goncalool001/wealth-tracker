import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CrudService } from '@/services/data/createCrudService';
import type { BaseDoc, CreateInput, UpdateInput } from '@/types/common';
import { useCurrentUid } from '@/hooks/useCurrentUid';

type KeyFactory = (uid: string) => readonly unknown[];

interface UpdateArgs<T extends BaseDoc> {
  id: string;
  patch: UpdateInput<T>;
}

interface MutationContext<T extends BaseDoc> {
  prev: T[] | undefined;
  key: readonly unknown[];
}

function requireUid(uid: string | undefined): string {
  if (!uid) throw new Error('No authenticated user');
  return uid;
}

/**
 * Builds list + create/update/remove hooks for one collection, with optimistic
 * cache updates and rollback. Used by every per-collection hook module so the
 * data-access pattern is defined once.
 */
export function createEntityHooks<T extends BaseDoc>(
  service: CrudService<T>,
  keyFactory: KeyFactory,
) {
  function useList() {
    const uid = useCurrentUid();
    return useQuery({
      queryKey: keyFactory(uid ?? 'anon'),
      queryFn: () => service.list(requireUid(uid)),
      enabled: Boolean(uid),
    });
  }

  function useCreate() {
    const uid = useCurrentUid();
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (input: CreateInput<T>) => service.create(requireUid(uid), input),
      onMutate: async (input): Promise<MutationContext<T> | undefined> => {
        if (!uid) return undefined;
        const key = keyFactory(uid);
        await qc.cancelQueries({ queryKey: key });
        const prev = qc.getQueryData<T[]>(key);
        const now = Date.now();
        const optimistic = { ...input, id: `temp_${now}`, createdAt: now, updatedAt: now } as T;
        qc.setQueryData<T[]>(key, [...(prev ?? []), optimistic]);
        return { prev, key };
      },
      onError: (_e, _v, ctx) => {
        if (ctx) qc.setQueryData(ctx.key, ctx.prev);
      },
      onSettled: () => {
        if (uid) void qc.invalidateQueries({ queryKey: keyFactory(uid) });
      },
    });
  }

  function useUpdate() {
    const uid = useCurrentUid();
    const qc = useQueryClient();
    return useMutation({
      mutationFn: ({ id, patch }: UpdateArgs<T>) => service.update(requireUid(uid), id, patch),
      onMutate: async ({ id, patch }): Promise<MutationContext<T> | undefined> => {
        if (!uid) return undefined;
        const key = keyFactory(uid);
        await qc.cancelQueries({ queryKey: key });
        const prev = qc.getQueryData<T[]>(key);
        qc.setQueryData<T[]>(
          key,
          (prev ?? []).map((item) =>
            item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item,
          ),
        );
        return { prev, key };
      },
      onError: (_e, _v, ctx) => {
        if (ctx) qc.setQueryData(ctx.key, ctx.prev);
      },
      onSettled: () => {
        if (uid) void qc.invalidateQueries({ queryKey: keyFactory(uid) });
      },
    });
  }

  function useUpsert() {
    const uid = useCurrentUid();
    const qc = useQueryClient();
    return useMutation({
      mutationFn: ({ id, data }: { id: string; data: CreateInput<T> }) =>
        service.set(requireUid(uid), id, data),
      onMutate: async ({ id, data }): Promise<MutationContext<T> | undefined> => {
        if (!uid) return undefined;
        const key = keyFactory(uid);
        await qc.cancelQueries({ queryKey: key });
        const prev = qc.getQueryData<T[]>(key);
        const now = Date.now();
        const existing = prev?.find((item) => item.id === id);
        const item = {
          ...data,
          id,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        } as T;
        qc.setQueryData<T[]>(
          key,
          existing
            ? (prev ?? []).map((i) => (i.id === id ? item : i))
            : [...(prev ?? []), item],
        );
        return { prev, key };
      },
      onError: (_e, _v, ctx) => {
        if (ctx) qc.setQueryData(ctx.key, ctx.prev);
      },
      onSettled: () => {
        if (uid) void qc.invalidateQueries({ queryKey: keyFactory(uid) });
      },
    });
  }

  function useRemove() {
    const uid = useCurrentUid();
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => service.remove(requireUid(uid), id),
      onMutate: async (id): Promise<MutationContext<T> | undefined> => {
        if (!uid) return undefined;
        const key = keyFactory(uid);
        await qc.cancelQueries({ queryKey: key });
        const prev = qc.getQueryData<T[]>(key);
        qc.setQueryData<T[]>(
          key,
          (prev ?? []).filter((item) => item.id !== id),
        );
        return { prev, key };
      },
      onError: (_e, _v, ctx) => {
        if (ctx) qc.setQueryData(ctx.key, ctx.prev);
      },
      onSettled: () => {
        if (uid) void qc.invalidateQueries({ queryKey: keyFactory(uid) });
      },
    });
  }

  return { useList, useCreate, useUpdate, useUpsert, useRemove };
}
