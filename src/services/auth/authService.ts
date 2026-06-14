import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '@/firebase/auth';
import { isFirebaseConfigured } from '@/firebase/config';
import type { AppUser } from '@/types/user';

export type AuthListener = (user: AppUser | null) => void;

/**
 * Auth abstraction so the rest of the app never imports the Firebase SDK
 * directly. Two implementations: real Google sign-in (Firebase) and a local
 * demo identity used when Firebase is not configured.
 */
export interface AuthService {
  /** Whether real Google sign-in is available (Firebase configured). */
  readonly isConfigured: boolean;
  /** Subscribe to auth state; invokes the listener immediately. Returns unsubscribe. */
  init(listener: AuthListener): () => void;
  signInWithGoogle(): Promise<void>;
  signInDemo(): Promise<void>;
  signOut(): Promise<void>;
}

export const DEMO_USER: AppUser = {
  uid: 'demo-user',
  displayName: 'Demo',
  email: 'demo@wealthtracker.app',
  photoURL: null,
  isDemo: true,
};

const DEMO_FLAG = 'wt:demo-auth';

function mapFirebaseUser(user: User): AppUser {
  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    isDemo: false,
  };
}

function requireAuth(): Auth {
  if (!auth) throw new Error('Firebase Auth is not configured');
  return auth;
}

const firebaseAuthService: AuthService = {
  isConfigured: true,
  init(listener) {
    return onAuthStateChanged(requireAuth(), (user) =>
      listener(user ? mapFirebaseUser(user) : null),
    );
  },
  async signInWithGoogle() {
    await signInWithPopup(requireAuth(), googleProvider);
  },
  async signInDemo() {
    throw new Error('Demo sign-in is only available when Firebase is not configured');
  },
  async signOut() {
    await firebaseSignOut(requireAuth());
  },
};

function createMockAuthService(): AuthService {
  let listener: AuthListener | null = null;

  const emit = () => {
    const active = localStorage.getItem(DEMO_FLAG) === '1';
    listener?.(active ? DEMO_USER : null);
  };

  return {
    isConfigured: false,
    init(next) {
      listener = next;
      emit();
      return () => {
        listener = null;
      };
    },
    async signInWithGoogle() {
      throw new Error('Google sign-in requires Firebase configuration');
    },
    async signInDemo() {
      localStorage.setItem(DEMO_FLAG, '1');
      emit();
    },
    async signOut() {
      localStorage.removeItem(DEMO_FLAG);
      emit();
    },
  };
}

export const authService: AuthService = isFirebaseConfigured
  ? firebaseAuthService
  : createMockAuthService();
