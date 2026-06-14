import { initializeApp, type FirebaseApp } from 'firebase/app';
import { firebaseConfig, isFirebaseConfigured } from '@/firebase/config';

/** The Firebase app instance, or null when running in local/demo mode. */
export const firebaseApp: FirebaseApp | null = isFirebaseConfigured
  ? initializeApp(firebaseConfig)
  : null;
