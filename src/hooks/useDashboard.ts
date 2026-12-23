import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { listRecentActivities, listTaskSummaries } from '@/services/dashboardService';

export const RECENT_ACTIVITY_LIMIT = 8;

export function useTaskSummaries(weddingId: string) {
  return useQuery({
    queryKey: queryKeys.taskSummaries(weddingId),
    queryFn: () => listTaskSummaries(weddingId),
  });
}

export function useRecentActivities(weddingId: string) {
  return useQuery({
    queryKey: queryKeys.activities(weddingId),
    queryFn: () => listRecentActivities(weddingId, RECENT_ACTIVITY_LIMIT),
  });
}
