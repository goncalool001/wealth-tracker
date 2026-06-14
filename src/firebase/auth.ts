import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/app';

/** The Firebase Auth instance, or null when running in local/demo mode. */
export const auth: Auth | null = firebaseApp ? getAuth(firebaseApp) : null;

export const googleProvider = new GoogleAuthProvider();
