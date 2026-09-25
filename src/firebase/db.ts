import { initializeFirestore, type Firestore } from 'firebase/firestore';
import { firebaseApp } from '@/firebase/app';

/**
 * The Firestore instance, or null when running in local/demo mode.
 * `ignoreUndefinedProperties` matches the localStorage backend (JSON drops
 * undefined), so optional fields left undefined don't throw on write.
 */
export const db: Firestore | null = firebaseApp
  ? initializeFirestore(firebaseApp, { ignoreUndefinedProperties: true })
  : null;
