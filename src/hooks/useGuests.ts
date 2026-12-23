import { useQuery } from '@tanstack/react-query';
import { useWorkspaceMutation } from '@/hooks/useWorkspaceMutation';
import { queryKeys } from '@/lib/queryKeys';
import type { GuestInput } from '@/schemas/guest';
import { createGuest, deleteGuest, importGuests, listGuests, updateGuest } from '@/services/guestService';

export function useGuests(weddingId: string) {
  return useQuery({ queryKey: queryKeys.guests(weddingId), queryFn: () => listGuests(weddingId) });
}

export function useGuestMutations(weddingId: string) {
  const keys = [queryKeys.guests(weddingId)];
  return {
    create: useWorkspaceMutation((input: GuestInput) => createGuest(weddingId, input), keys, weddingId),
    update: useWorkspaceMutation(
      ({ id, input }: { id: string; input: GuestInput }) => updateGuest(id, input),
      keys,
      weddingId,
    ),
    remove: useWorkspaceMutation((id: string) => deleteGuest(id), keys, weddingId),
    importMany: useWorkspaceMutation(
      (guests: GuestInput[]) => importGuests(weddingId, guests),
      keys,
      weddingId,
    ),
  };
}
