import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { listWeddingEvents } from '@/services/weddingService';

export function useWeddingEvents(weddingId: string) {
  return useQuery({
    queryKey: queryKeys.weddingEvents(weddingId),
    queryFn: () => listWeddingEvents(weddingId),
  });
}
