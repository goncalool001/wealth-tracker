import { isFirebaseConfigured } from '@/firebase/config';
import type { BaseDoc, CreateInput, UpdateInput } from '@/types/common';
import type { CollectionRef, DataBackend } from '@/services/data/backend';
import { firestoreBackend } from '@/services/data/firestoreBackend';
import { localBackend } from '@/services/data/localBackend';

/** The backend chosen once at startup: Firestore when configured, else local/demo. */
export const activeBackend: DataBackend = isFirebaseConfigured ? firestoreBackend : localBackend;

/** Fully-typed CRUD surface for a single collection, scoped per user. */
export interface CrudService<T extends BaseDoc> {
  list(uid: string): Promise<T[]>;
  get(uid: string, id: string): Promise<T | null>;
  create(uid: string, data: CreateInput<T>): Promise<T>;
  set(uid: string, id: string, data: CreateInput<T>): Promise<T>;
  update(uid: string, id: string, patch: UpdateInput<T>): Promise<T>;
  remove(uid: string, id: string): Promise<void>;
}

export function createCrudService<T extends BaseDoc>(
  collection: string,
  subcollection = 'items',
): CrudService<T> {
  const ref: CollectionRef = { collection, subcollection };
  return {
    list: (uid) => activeBackend.list<T>(ref, uid),
    get: (uid, id) => activeBackend.get<T>(ref, uid, id),
    create: (uid, data) => activeBackend.create<T>(ref, uid, data),
    set: (uid, id, data) => activeBackend.set<T>(ref, uid, id, data),
    update: (uid, id, patch) => activeBackend.update<T>(ref, uid, id, patch),
    remove: (uid, id) => activeBackend.remove(ref, uid, id),
  };
}
