import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { queryKeys } from '@/lib/queryKeys';
import type { CreateWeddingValues, WeddingProfileValues } from '@/schemas/wedding';
import { createWedding, getWorkspace, updateWeddingProfile } from '@/services/weddingService';

export function useWorkspaceQuery() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  return useQuery({
    queryKey: queryKeys.workspace(userId),
    queryFn: () => getWorkspace(userId),
    enabled: userId !== '',
  });
}

export function useCreateWedding() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (values: CreateWeddingValues) => createWedding(values),
    onSuccess: async () => {
      if (user) await queryClient.invalidateQueries({ queryKey: queryKeys.workspace(user.id) });
    },
  });
}

export function useUpdateWeddingProfile(weddingId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (values: WeddingProfileValues) => updateWeddingProfile(weddingId, values),
    onSuccess: async () => {
      if (user) await queryClient.invalidateQueries({ queryKey: queryKeys.workspace(user.id) });
    },
  });
}
