import type { Savings, SavingsTransaction } from '@/types/domain';
import { percentOf, sumMoney } from '@/utils/money';

export interface SavingsSummary {
  bride: number;
  groom: number;
  combined: number;
  target: number;
  remaining: number;
  progressPercent: number;
  monthlyContribution: number;
}

export function summarizeSavings(savings: readonly Savings[]): SavingsSummary {
  const amountFor = (role: 'bride' | 'groom') =>
    sumMoney(savings.filter((row) => row.role === role).map((row) => row.currentAmount));
  const combined = sumMoney(savings.map((row) => row.currentAmount));
  const target = sumMoney(savings.map((row) => row.targetAmount));
  return {
    bride: amountFor('bride'),
    groom: amountFor('groom'),
    combined,
    target,
    remaining: Math.max(0, sumMoney([target, -combined])),
    progressPercent: percentOf(combined, target),
    monthlyContribution: sumMoney(savings.map((row) => row.monthlyContribution)),
  };
}

export interface MonthlySavings {
  /** "YYYY-MM" */
  month: string;
  total: number;
  bySavingsId: Record<string, number>;
}

/** Groups contributions by calendar month, newest first. */
export function monthlySavingsHistory(transactions: readonly SavingsTransaction[]): MonthlySavings[] {
  const months = new Map<string, MonthlySavings>();
  for (const transaction of transactions) {
    const month = transaction.transactionDate.slice(0, 7);
    const entry = months.get(month) ?? { month, total: 0, bySavingsId: {} };
    entry.total = sumMoney([entry.total, transaction.amount]);
    entry.bySavingsId[transaction.savingsId] = sumMoney([
      entry.bySavingsId[transaction.savingsId] ?? 0,
      transaction.amount,
    ]);
    months.set(month, entry);
  }
  return [...months.values()].sort((a, b) => b.month.localeCompare(a.month));
}

/** "2027-03" -> "March 2027" */
export function formatMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  if (!year || !monthNumber) return month;
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, monthNumber - 1, 1)),
  );
}
