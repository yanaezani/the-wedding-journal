import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useWorkspaceMutation } from '@/hooks/useWorkspaceMutation';
import { queryKeys } from '@/lib/queryKeys';
import type { BudgetCategoryInput, ExpenseInput } from '@/schemas/budget';
import {
  createBudgetCategory,
  createExpense,
  deleteBudgetCategory,
  deleteExpense,
  listBudgetCategories,
  listExpenses,
  updateBudgetCategory,
  updateBudgetTarget,
  updateExpense,
} from '@/services/budgetService';

export function useBudgetCategories(weddingId: string) {
  return useQuery({
    queryKey: queryKeys.budgetCategories(weddingId),
    queryFn: () => listBudgetCategories(weddingId),
  });
}

export function useExpenses(weddingId: string) {
  return useQuery({ queryKey: queryKeys.expenses(weddingId), queryFn: () => listExpenses(weddingId) });
}

export function useBudgetMutations(weddingId: string) {
  const { user } = useAuth();
  const categories = [queryKeys.budgetCategories(weddingId)];
  const expenses = [queryKeys.expenses(weddingId)];
  return {
    createCategory: useWorkspaceMutation(
      (input: BudgetCategoryInput) => createBudgetCategory(weddingId, input),
      categories,
      weddingId,
    ),
    updateCategory: useWorkspaceMutation(
      ({ id, input }: { id: string; input: BudgetCategoryInput }) => updateBudgetCategory(id, input),
      categories,
      weddingId,
    ),
    deleteCategory: useWorkspaceMutation((id: string) => deleteBudgetCategory(id), categories, weddingId),
    createExpense: useWorkspaceMutation(
      (input: ExpenseInput) => createExpense(weddingId, input),
      expenses,
      weddingId,
    ),
    updateExpense: useWorkspaceMutation(
      ({ id, input }: { id: string; input: ExpenseInput }) => updateExpense(id, input),
      expenses,
      weddingId,
    ),
    deleteExpense: useWorkspaceMutation((id: string) => deleteExpense(id), expenses, weddingId),
    updateBudgetTarget: useWorkspaceMutation(
      (budgetTarget: number | null) => updateBudgetTarget(weddingId, budgetTarget),
      [queryKeys.workspace(user?.id ?? '')],
      weddingId,
    ),
  };
}
