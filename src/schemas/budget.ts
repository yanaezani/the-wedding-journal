import { z } from 'zod';
import { isValidIsoDate } from '@/utils/dates';
import { isMoneyString, moneyToInput, parseMoney } from '@/utils/money';
import type { BudgetCategory, Expense, Savings } from '@/types/domain';

const MONEY_ERROR = 'Enter an amount like 1500 or 1500.50.';

/** Required non-negative amount entered as text, output as a number. */
export const moneyField = z
  .string()
  .trim()
  .min(1, 'Please enter an amount.')
  .refine(isMoneyString, MONEY_ERROR)
  .transform((value) => parseMoney(value) ?? 0);

/** Optional amount: empty -> null. */
export const optionalMoneyField = z
  .string()
  .trim()
  .refine((value) => value === '' || isMoneyString(value), MONEY_ERROR)
  .transform((value) => parseMoney(value));

const optionalDateField = z
  .string()
  .trim()
  .refine((value) => value === '' || isValidIsoDate(value), 'Please enter a valid date.')
  .transform((value) => (value === '' ? null : value));

export const budgetCategorySchema = z.object({
  name: z.string().trim().min(1, 'Please name the category.').max(80, 'Name is too long.'),
  estimatedAmount: moneyField,
  notes: z.string().trim().max(2000, 'Too long.'),
});
export type BudgetCategoryFormInput = z.input<typeof budgetCategorySchema>;
export type BudgetCategoryInput = z.output<typeof budgetCategorySchema>;

export function categoryToForm(category?: BudgetCategory): BudgetCategoryFormInput {
  return {
    name: category?.name ?? '',
    estimatedAmount: category ? moneyToInput(category.estimatedAmount) : '0',
    notes: category?.notes ?? '',
  };
}

export const expenseSchema = z
  .object({
    description: z.string().trim().min(1, 'Please describe the expense.').max(200, 'Too long.'),
    categoryId: z.string().min(1, 'Please choose a category.'),
    amount: moneyField,
    amountPaid: moneyField,
    dueDate: optionalDateField,
    paymentDate: optionalDateField,
    paidBy: z.enum(['bride', 'groom', 'shared']),
    paymentMethod: z.enum(['', 'cash', 'bank_transfer', 'card', 'ewallet', 'cheque', 'other']),
    notes: z.string().trim().max(2000, 'Too long.'),
  })
  .refine((values) => values.amountPaid <= values.amount, {
    error: 'Amount paid cannot be more than the total.',
    path: ['amountPaid'],
  });
export type ExpenseFormInput = z.input<typeof expenseSchema>;
export type ExpenseInput = z.output<typeof expenseSchema>;

export function expenseToForm(expense: Expense | undefined, defaultCategoryId: string): ExpenseFormInput {
  return {
    description: expense?.description ?? '',
    categoryId: expense?.categoryId ?? defaultCategoryId,
    amount: expense ? moneyToInput(expense.amount) : '',
    amountPaid: expense ? moneyToInput(expense.amountPaid) : '0',
    dueDate: expense?.dueDate ?? '',
    paymentDate: expense?.paymentDate ?? '',
    paidBy: expense?.paidBy ?? 'shared',
    paymentMethod: expense?.paymentMethod ?? '',
    notes: expense?.notes ?? '',
  };
}

export const savingsSchema = z.object({
  openingBalance: moneyField,
  monthlyContribution: moneyField,
  targetAmount: moneyField,
  notes: z.string().trim().max(2000, 'Too long.'),
});
export type SavingsFormInput = z.input<typeof savingsSchema>;
export type SavingsInput = z.output<typeof savingsSchema>;

export function savingsToForm(savings: Savings): SavingsFormInput {
  return {
    openingBalance: moneyToInput(savings.openingBalance),
    monthlyContribution: moneyToInput(savings.monthlyContribution),
    targetAmount: moneyToInput(savings.targetAmount),
    notes: savings.notes,
  };
}

export const savingsTransactionSchema = z.object({
  kind: z.enum(['deposit', 'withdrawal']),
  amount: moneyField.refine((value) => value > 0, 'Amount must be more than zero.'),
  transactionDate: z.string().trim().refine(isValidIsoDate, 'Please enter a valid date.'),
  note: z.string().trim().max(500, 'Too long.'),
});
export type SavingsTransactionFormInput = z.input<typeof savingsTransactionSchema>;
export type SavingsTransactionInput = z.output<typeof savingsTransactionSchema>;

export const budgetTargetSchema = z.object({ budgetTarget: optionalMoneyField });
export type BudgetTargetFormInput = z.input<typeof budgetTargetSchema>;
