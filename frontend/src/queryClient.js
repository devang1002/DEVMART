import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes data stays fresh
      gcTime: 1000 * 60 * 15,   // 15 minutes cache retention
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});
