import type { BudgetCategory, Expense, Payer, PaymentStatus } from '@/types/domain';
import { sumMoney } from '@/utils/money';

export interface CategoryBreakdown {
  category: BudgetCategory;
  actual: number;
  paid: number;
  outstanding: number;
  /** Estimate minus actual spending; negative means over budget. */
  remaining: number;
  status: PaymentStatus | 'no_spending';
}

export interface BudgetSummary {
  /** The couple's overall target if set, otherwise the sum of category estimates. */
  totalBudget: number;
  totalEstimated: number;
  actual: number;
  paid: number;
  outstanding: number;
  remaining: number;
  categories: CategoryBreakdown[];
}

export function derivePaymentStatus(amount: number, amountPaid: number): PaymentStatus {
  if (amountPaid <= 0) return 'unpaid';
  return amountPaid >= amount ? 'paid' : 'partially_paid';
}

function categoryStatus(actual: number, paid: number): CategoryBreakdown['status'] {
  if (actual <= 0) return 'no_spending';
  return derivePaymentStatus(actual, paid);
}

export function summarizeBudget(
  categories: readonly BudgetCategory[],
  expenses: readonly Expense[],
  budgetTarget: number | null,
): BudgetSummary {
  const breakdown = categories.map((category) => {
    const own = expenses.filter((expense) => expense.categoryId === category.id);
    const actual = sumMoney(own.map((expense) => expense.amount));
    const paid = sumMoney(own.map((expense) => expense.amountPaid));
    return {
      category,
      actual,
      paid,
      outstanding: sumMoney([actual, -paid]),
      remaining: sumMoney([category.estimatedAmount, -actual]),
      status: categoryStatus(actual, paid),
    };
  });

  const totalEstimated = sumMoney(categories.map((category) => category.estimatedAmount));
  const actual = sumMoney(expenses.map((expense) => expense.amount));
  const paid = sumMoney(expenses.map((expense) => expense.amountPaid));
  const totalBudget = budgetTarget ?? totalEstimated;

  return {
    totalBudget,
    totalEstimated,
    actual,
    paid,
    outstanding: sumMoney([actual, -paid]),
    remaining: sumMoney([totalBudget, -actual]),
    categories: breakdown,
  };
}

/** Amount actually paid so far by each payer. */
export function contributionsByPayer(expenses: readonly Expense[]): Record<Payer, number> {
  const totals: Record<Payer, number> = { bride: 0, groom: 0, shared: 0 };
  for (const expense of expenses) {
    totals[expense.paidBy] = sumMoney([totals[expense.paidBy], expense.amountPaid]);
  }
  return totals;
}
