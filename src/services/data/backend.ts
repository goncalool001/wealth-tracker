import type { BaseDoc, CreateInput, UpdateInput } from '@/types/common';

/** Identifies a per-user collection: `${collection}/{uid}/${subcollection}`. */
export interface CollectionRef {
  collection: string;
  subcollection: string;
}

/**
 * Storage-agnostic CRUD over a per-user collection. Two implementations exist:
 * Firestore (when configured) and a localStorage demo backend. Every operation
 * is scoped to `uid` so users can never read or write each other's data.
 */
export interface DataBackend {
  list<T extends BaseDoc>(ref: CollectionRef, uid: string): Promise<T[]>;
  create<T extends BaseDoc>(ref: CollectionRef, uid: string, data: CreateInput<T>): Promise<T>;
  /** Create or overwrite a document with a caller-chosen id (idempotent upserts). */
  set<T extends BaseDoc>(
    ref: CollectionRef,
    uid: string,
    id: string,
    data: CreateInput<T>,
  ): Promise<T>;
  update<T extends BaseDoc>(
    ref: CollectionRef,
    uid: string,
    id: string,
    patch: UpdateInput<T>,
  ): Promise<T>;
  remove(ref: CollectionRef, uid: string, id: string): Promise<void>;
  /** Fetch a single document, or null if it does not exist. */
  get<T extends BaseDoc>(ref: CollectionRef, uid: string, id: string): Promise<T | null>;
}

export const docPath = (ref: CollectionRef, uid: string): string =>
  `${ref.collection}/${uid}/${ref.subcollection}`;
