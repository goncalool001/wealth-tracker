import type { BaseDoc, CreateInput, UpdateInput } from '@/types/common';
import { docPath, type CollectionRef, type DataBackend } from '@/services/data/backend';

/**
 * localStorage-backed demo backend. Keyed by the same per-user path Firestore
 * uses, so the isolation guarantee holds and switching backends is transparent.
 */
const STORAGE_PREFIX = 'wt:data';

const storageKey = (ref: CollectionRef, uid: string): string =>
  `${STORAGE_PREFIX}:${docPath(ref, uid)}`;

function readAll<T extends BaseDoc>(ref: CollectionRef, uid: string): T[] {
  try {
    const raw = localStorage.getItem(storageKey(ref, uid));
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeAll<T extends BaseDoc>(ref: CollectionRef, uid: string, items: T[]): void {
  localStorage.setItem(storageKey(ref, uid), JSON.stringify(items));
}

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

export const localBackend: DataBackend = {
  async list<T extends BaseDoc>(ref: CollectionRef, uid: string): Promise<T[]> {
    return readAll<T>(ref, uid);
  },

  async get<T extends BaseDoc>(ref: CollectionRef, uid: string, id: string): Promise<T | null> {
    return readAll<T>(ref, uid).find((item) => item.id === id) ?? null;
  },

  async create<T extends BaseDoc>(
    ref: CollectionRef,
    uid: string,
    data: CreateInput<T>,
  ): Promise<T> {
    const now = Date.now();
    const item = { ...data, id: newId(), createdAt: now, updatedAt: now } as T;
    writeAll(ref, uid, [...readAll<T>(ref, uid), item]);
    return item;
  },

  async set<T extends BaseDoc>(
    ref: CollectionRef,
    uid: string,
    id: string,
    data: CreateInput<T>,
  ): Promise<T> {
    const now = Date.now();
    const existing = readAll<T>(ref, uid);
    const prev = existing.find((item) => item.id === id);
    const item = {
      ...data,
      id,
      createdAt: prev?.createdAt ?? now,
      updatedAt: now,
    } as T;
    writeAll(
      ref,
      uid,
      prev ? existing.map((i) => (i.id === id ? item : i)) : [...existing, item],
    );
    return item;
  },

  async update<T extends BaseDoc>(
    ref: CollectionRef,
    uid: string,
    id: string,
    patch: UpdateInput<T>,
  ): Promise<T> {
    const existing = readAll<T>(ref, uid);
    const prev = existing.find((item) => item.id === id);
    if (!prev) throw new Error(`Document ${id} not found`);
    const item = { ...prev, ...patch, updatedAt: Date.now() } as T;
    writeAll(
      ref,
      uid,
      existing.map((i) => (i.id === id ? item : i)),
    );
    return item;
  },

  async remove(ref: CollectionRef, uid: string, id: string): Promise<void> {
    writeAll(
      ref,
      uid,
      readAll(ref, uid).filter((item) => item.id !== id),
    );
  },
};
