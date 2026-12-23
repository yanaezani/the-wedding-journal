import { useQuery } from '@tanstack/react-query';
import { useWorkspaceMutation } from '@/hooks/useWorkspaceMutation';
import { queryKeys } from '@/lib/queryKeys';
import type { SavingsInput, SavingsTransactionInput } from '@/schemas/budget';
import {
  addSavingsTransaction,
  deleteSavingsTransaction,
  listSavings,
  listSavingsTransactions,
  updateSavings,
} from '@/services/savingsService';
import type { WeddingMember } from '@/types/domain';

export function useSavings(weddingId: string, members: readonly WeddingMember[]) {
  return useQuery({
    queryKey: [...queryKeys.savings(weddingId), members.map((member) => member.userId).join(',')],
    queryFn: () => listSavings(weddingId, members),
  });
}

export function useSavingsTransactions(weddingId: string) {
  return useQuery({
    queryKey: queryKeys.savingsTransactions(weddingId),
    queryFn: () => listSavingsTransactions(weddingId),
  });
}

export function useSavingsMutations(weddingId: string) {
  // Transactions change the savings balance (database trigger), so both are refreshed.
  const keys = [queryKeys.savings(weddingId), queryKeys.savingsTransactions(weddingId)];
  return {
    updateSavings: useWorkspaceMutation(
      ({ id, input }: { id: string; input: SavingsInput }) => updateSavings(id, input),
      keys,
      weddingId,
    ),
    addTransaction: useWorkspaceMutation(
      ({ savingsId, input }: { savingsId: string; input: SavingsTransactionInput }) =>
        addSavingsTransaction(weddingId, savingsId, input),
      keys,
      weddingId,
    ),
    deleteTransaction: useWorkspaceMutation((id: string) => deleteSavingsTransaction(id), keys, weddingId),
  };
}
