import { QueryClient } from '@tanstack/react-query';

/**
 * Shared TanStack Query client. Server state lives here (never in Zustand).
 * Per-query options (e.g. hourly price refetch) are set at the hook level.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});
