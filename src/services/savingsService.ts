import { raise } from '@/lib/errors';
import { supabase } from '@/lib/supabase/client';
import type { SavingsInput, SavingsTransactionInput } from '@/schemas/budget';
import type { Savings, SavingsTransaction, WeddingMember } from '@/types/domain';

export async function listSavings(weddingId: string, members: readonly WeddingMember[]): Promise<Savings[]> {
  const { data, error } = await supabase.from('savings').select('*').eq('wedding_id', weddingId);
  if (error) raise(error);
  const roleOrder = { bride: 0, groom: 1 } as const;
  return data
    .map((row) => {
      const member = members.find((candidate) => candidate.userId === row.user_id);
      return {
        id: row.id,
        userId: row.user_id,
        role: member?.role ?? null,
        memberName: member?.displayName ?? '',
        openingBalance: row.opening_balance,
        currentAmount: row.current_amount,
        monthlyContribution: row.monthly_contribution,
        targetAmount: row.target_amount,
        notes: row.notes,
        updatedAt: row.updated_at,
      };
    })
    .sort((a, b) => (a.role ? roleOrder[a.role] : 2) - (b.role ? roleOrder[b.role] : 2));
}

export async function updateSavings(savingsId: string, input: SavingsInput): Promise<void> {
  const { error } = await supabase
    .from('savings')
    .update({
      opening_balance: input.openingBalance,
      monthly_contribution: input.monthlyContribution,
      target_amount: input.targetAmount,
      notes: input.notes,
    })
    .eq('id', savingsId);
  if (error) raise(error);
}

export async function listSavingsTransactions(weddingId: string): Promise<SavingsTransaction[]> {
  const { data, error } = await supabase
    .from('savings_transactions')
    .select('*')
    .eq('wedding_id', weddingId)
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) raise(error);
  return data.map((row) => ({
    id: row.id,
    savingsId: row.savings_id,
    amount: row.amount,
    transactionDate: row.transaction_date,
    note: row.note,
  }));
}

export async function addSavingsTransaction(
  weddingId: string,
  savingsId: string,
  input: SavingsTransactionInput,
): Promise<void> {
  const { error } = await supabase.from('savings_transactions').insert({
    wedding_id: weddingId,
    savings_id: savingsId,
    amount: input.kind === 'withdrawal' ? -input.amount : input.amount,
    transaction_date: input.transactionDate,
    note: input.note,
  });
  if (error) raise(error);
}

export async function deleteSavingsTransaction(transactionId: string): Promise<void> {
  const { error } = await supabase.from('savings_transactions').delete().eq('id', transactionId);
  if (error) raise(error);
}
