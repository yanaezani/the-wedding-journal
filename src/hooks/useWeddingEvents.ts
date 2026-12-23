import { useQuery } from '@tanstack/react-query';
import { useWorkspaceMutation } from '@/hooks/useWorkspaceMutation';
import { queryKeys } from '@/lib/queryKeys';
import type { EventInput } from '@/schemas/event';
import { createEvent, deleteEvent, listEvents, updateEvent } from '@/services/eventService';

export function useWeddingEvents(weddingId: string) {
  return useQuery({ queryKey: queryKeys.weddingEvents(weddingId), queryFn: () => listEvents(weddingId) });
}

export function useEventMutations(weddingId: string) {
  const keys = [queryKeys.weddingEvents(weddingId)];
  return {
    create: useWorkspaceMutation((input: EventInput) => createEvent(weddingId, input), keys, weddingId),
    update: useWorkspaceMutation(
      ({ id, input }: { id: string; input: EventInput }) => updateEvent(id, input),
      keys,
      weddingId,
    ),
    remove: useWorkspaceMutation((id: string) => deleteEvent(id), keys, weddingId),
  };
}
