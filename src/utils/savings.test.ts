import { describe, expect, it } from 'vitest';
import { makeSavings, makeTransaction } from '@/test/fixtures';
import { formatMonth, monthlySavingsHistory, summarizeSavings } from '@/utils/savings';

describe('summarizeSavings', () => {
  it('combines both partners and reports progress', () => {
    const summary = summarizeSavings([
      makeSavings({ role: 'bride', currentAmount: 3000, targetAmount: 10000, monthlyContribution: 500 }),
      makeSavings({ role: 'groom', currentAmount: 2000.5, targetAmount: 10000, monthlyContribution: 700 }),
    ]);
    expect(summary).toEqual({
      bride: 3000,
      groom: 2000.5,
      combined: 5000.5,
      target: 20000,
      remaining: 14999.5,
      progressPercent: 25,
      monthlyContribution: 1200,
    });
  });

  it('never reports a negative remaining amount', () => {
    expect(summarizeSavings([makeSavings({ currentAmount: 500, targetAmount: 100 })]).remaining).toBe(0);
  });

  it('handles no savings rows', () => {
    expect(summarizeSavings([]).progressPercent).toBe(0);
  });
});

describe('monthlySavingsHistory', () => {
  it('groups by month, newest first, netting withdrawals', () => {
    const history = monthlySavingsHistory([
      makeTransaction({ savingsId: 'a', amount: 500, transactionDate: '2026-01-05' }),
      makeTransaction({ savingsId: 'b', amount: 300, transactionDate: '2026-01-20' }),
      makeTransaction({ savingsId: 'a', amount: -100, transactionDate: '2026-01-28' }),
      makeTransaction({ savingsId: 'a', amount: 250, transactionDate: '2026-02-01' }),
    ]);
    expect(history.map((month) => month.month)).toEqual(['2026-02', '2026-01']);
    expect(history[1]).toEqual({ month: '2026-01', total: 700, bySavingsId: { a: 400, b: 300 } });
  });
});

describe('formatMonth', () => {
  it('formats a YYYY-MM key', () => {
    expect(formatMonth('2027-03')).toBe('March 2027');
    expect(formatMonth('bad')).toBe('bad');
  });
});
