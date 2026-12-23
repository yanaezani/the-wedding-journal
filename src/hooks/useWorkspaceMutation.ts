import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';

/**
 * A mutation that refreshes the given queries afterwards, plus the activity feed,
 * since every workspace change is logged by a database trigger.
 */
export function useWorkspaceMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  invalidate: readonly QueryKey[],
  weddingId: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (variables: TVariables) => {
      await mutationFn(variables);
    },
    onSettled: () =>
      Promise.all(
        [...invalidate, ['activities', weddingId]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
