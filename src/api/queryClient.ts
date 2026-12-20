import { QueryClient } from "@tanstack/react-query";
import axios from "axios";

// React Query v5 defaults: staleTime 30s, retry 1, refetch on window focus for live updates.
// 4xx answers are final (bad input, no mess yet, not allowed), so only network/5xx errors retry once.
function shouldRetry(failureCount: number, error: unknown): boolean {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  if (status !== undefined && status >= 400 && status < 500) return false;
  return failureCount < 1;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: shouldRetry,
      refetchOnWindowFocus: true,
    },
    mutations: { retry: false },
  },
});
