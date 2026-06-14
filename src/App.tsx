import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from '@/services/queryClient';
import { router } from '@/routes/router';
import { useApplyTheme } from '@/hooks/useApplyTheme';
import { useInitAuth } from '@/hooks/useInitAuth';
import { Toaster } from '@/components/common/Toaster';

export default function App() {
  useApplyTheme();
  useInitAuth();

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
}
