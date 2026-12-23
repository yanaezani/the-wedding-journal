import { raise } from '@/lib/errors';
import { supabase } from '@/lib/supabase/client';
import type { BudgetCategoryInput, ExpenseInput } from '@/schemas/budget';
import type { Tables } from '@/types/database';
import type { BudgetCategory, Expense } from '@/types/domain';
import { derivePaymentStatus } from '@/utils/budget';

function toCategory(row: Tables<'budget_categories'>): BudgetCategory {
  return {
    id: row.id,
    name: row.name,
    estimatedAmount: row.estimated_amount,
    notes: row.notes,
    isDefault: row.is_default,
    sortOrder: row.sort_order,
  };
}

function toExpense(row: Tables<'expenses'>): Expense {
  return {
    id: row.id,
    categoryId: row.category_id,
    description: row.description,
    amount: row.amount,
    amountPaid: row.amount_paid,
    dueDate: row.due_date,
    paymentDate: row.payment_date,
    paidBy: row.paid_by,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    notes: row.notes,
  };
}

export async function listBudgetCategories(weddingId: string): Promise<BudgetCategory[]> {
  const { data, error } = await supabase
    .from('budget_categories')
    .select('*')
    .eq('wedding_id', weddingId)
    .order('sort_order')
    .order('name');
  if (error) raise(error);
  return data.map(toCategory);
}

export async function createBudgetCategory(weddingId: string, input: BudgetCategoryInput): Promise<void> {
  const { data: last } = await supabase
    .from('budget_categories')
    .select('sort_order')
    .eq('wedding_id', weddingId)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from('budget_categories').insert({
    wedding_id: weddingId,
    name: input.name,
    estimated_amount: input.estimatedAmount,
    notes: input.notes,
    sort_order: (last?.sort_order ?? 0) + 1,
  });
  if (error) raise(error);
}

export async function updateBudgetCategory(categoryId: string, input: BudgetCategoryInput): Promise<void> {
  const { error } = await supabase
    .from('budget_categories')
    .update({ name: input.name, estimated_amount: input.estimatedAmount, notes: input.notes })
    .eq('id', categoryId);
  if (error) raise(error);
}

/** Fails with `invalid_input` when the category still has expenses (foreign key restrict). */
export async function deleteBudgetCategory(categoryId: string): Promise<void> {
  const { error } = await supabase.from('budget_categories').delete().eq('id', categoryId);
  if (error) raise(error);
}

export async function listExpenses(weddingId: string): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('wedding_id', weddingId)
    .order('created_at', { ascending: false });
  if (error) raise(error);
  return data.map(toExpense);
}

function expenseColumns(input: ExpenseInput) {
  return {
    category_id: input.categoryId,
    description: input.description,
    amount: input.amount,
    amount_paid: input.amountPaid,
    due_date: input.dueDate,
    payment_date: input.paymentDate,
    paid_by: input.paidBy,
    payment_method: input.paymentMethod === '' ? null : input.paymentMethod,
    payment_status: derivePaymentStatus(input.amount, input.amountPaid),
    notes: input.notes,
  };
}

export async function createExpense(weddingId: string, input: ExpenseInput): Promise<void> {
  const { error } = await supabase
    .from('expenses')
    .insert({ wedding_id: weddingId, ...expenseColumns(input) });
  if (error) raise(error);
}

export async function updateExpense(expenseId: string, input: ExpenseInput): Promise<void> {
  const { error } = await supabase.from('expenses').update(expenseColumns(input)).eq('id', expenseId);
  if (error) raise(error);
}

export async function deleteExpense(expenseId: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', expenseId);
  if (error) raise(error);
}

export async function updateBudgetTarget(weddingId: string, budgetTarget: number | null): Promise<void> {
  const { error } = await supabase
    .from('weddings')
    .update({ budget_target: budgetTarget })
    .eq('id', weddingId);
  if (error) raise(error);
}
