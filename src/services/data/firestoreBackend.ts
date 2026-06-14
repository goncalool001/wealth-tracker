import {
  addDoc,
  collection as fsCollection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore';
import { db } from '@/firebase/db';
import type { BaseDoc, CreateInput, UpdateInput } from '@/types/common';
import { docPath, type CollectionRef, type DataBackend } from '@/services/data/backend';

function requireDb(): Firestore {
  if (!db) throw new Error('Firestore is not configured');
  return db;
}

const fromDoc = <T extends BaseDoc>(id: string, data: DocumentData): T =>
  ({ ...(data as Omit<T, 'id'>), id }) as T;

export const firestoreBackend: DataBackend = {
  async list<T extends BaseDoc>(ref: CollectionRef, uid: string): Promise<T[]> {
    const snap = await getDocs(fsCollection(requireDb(), docPath(ref, uid)));
    return snap.docs.map((d) => fromDoc<T>(d.id, d.data()));
  },

  async get<T extends BaseDoc>(ref: CollectionRef, uid: string, id: string): Promise<T | null> {
    const snap = await getDoc(doc(requireDb(), docPath(ref, uid), id));
    return snap.exists() ? fromDoc<T>(snap.id, snap.data()) : null;
  },

  async create<T extends BaseDoc>(
    ref: CollectionRef,
    uid: string,
    data: CreateInput<T>,
  ): Promise<T> {
    const now = Date.now();
    const payload = { ...data, createdAt: now, updatedAt: now };
    const created = await addDoc(fsCollection(requireDb(), docPath(ref, uid)), payload);
    return { ...payload, id: created.id } as T;
  },

  async set<T extends BaseDoc>(
    ref: CollectionRef,
    uid: string,
    id: string,
    data: CreateInput<T>,
  ): Promise<T> {
    const docRef = doc(requireDb(), docPath(ref, uid), id);
    const prev = await getDoc(docRef);
    const now = Date.now();
    const createdAt =
      prev.exists() && typeof prev.data().createdAt === 'number'
        ? (prev.data().createdAt as number)
        : now;
    const payload = { ...data, createdAt, updatedAt: now };
    await setDoc(docRef, payload);
    return { ...payload, id } as T;
  },

  async update<T extends BaseDoc>(
    ref: CollectionRef,
    uid: string,
    id: string,
    patch: UpdateInput<T>,
  ): Promise<T> {
    const docRef = doc(requireDb(), docPath(ref, uid), id);
    await updateDoc(docRef, { ...patch, updatedAt: Date.now() });
    const updated = await getDoc(docRef);
    return fromDoc<T>(updated.id, updated.data() ?? {});
  },

  async remove(ref: CollectionRef, uid: string, id: string): Promise<void> {
    await deleteDoc(doc(requireDb(), docPath(ref, uid), id));
  },
};
