import { QueryClient } from '@tanstack/react-query';
import { AppError } from '@/lib/errors';

const NON_RETRYABLE_CODES = new Set(['not_authenticated', 'permission_denied', 'not_found']);
const MAX_RETRIES = 2;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        retry: (failureCount, error) =>
          failureCount < MAX_RETRIES && !(error instanceof AppError && NON_RETRYABLE_CODES.has(error.code)),
      },
      mutations: { retry: false },
    },
  });
}
