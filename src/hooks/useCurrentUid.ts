import { useAuthStore } from '@/store/authStore';

/** The current user's uid, or undefined when not authenticated. */
export function useCurrentUid(): string | undefined {
  return useAuthStore((s) => s.user?.uid);
}
