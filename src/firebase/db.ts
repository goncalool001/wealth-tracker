import { getFirestore, type Firestore } from 'firebase/firestore';
import { firebaseApp } from '@/firebase/app';

/** The Firestore instance, or null when running in local/demo mode. */
export const db: Firestore | null = firebaseApp ? getFirestore(firebaseApp) : null;
