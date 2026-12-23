import { describe, expect, it } from 'vitest';
import { makeCategory, makeExpense } from '@/test/fixtures';
import { contributionsByPayer, derivePaymentStatus, summarizeBudget } from '@/utils/budget';

describe('derivePaymentStatus', () => {
  it('derives unpaid, partially paid and paid', () => {
    expect(derivePaymentStatus(1000, 0)).toBe('unpaid');
    expect(derivePaymentStatus(1000, 400)).toBe('partially_paid');
    expect(derivePaymentStatus(1000, 1000)).toBe('paid');
  });
});

describe('summarizeBudget', () => {
  const venue = makeCategory({ name: 'Venue', estimatedAmount: 10000 });
  const attire = makeCategory({ name: 'Attire', estimatedAmount: 3000 });
  const expenses = [
    makeExpense({ categoryId: venue.id, amount: 6000, amountPaid: 2000 }),
    makeExpense({ categoryId: attire.id, amount: 3500.5, amountPaid: 3500.5 }),
  ];

  it('uses the sum of estimates when there is no overall target', () => {
    const summary = summarizeBudget([venue, attire], expenses, null);
    expect(summary.totalEstimated).toBe(13000);
    expect(summary.totalBudget).toBe(13000);
    expect(summary.actual).toBe(9500.5);
    expect(summary.paid).toBe(5500.5);
    expect(summary.outstanding).toBe(4000);
    expect(summary.remaining).toBe(3499.5);
  });

  it('prefers the overall target and reports overspending as negative remaining', () => {
    expect(summarizeBudget([venue, attire], expenses, 9000).remaining).toBe(-500.5);
  });

  it('breaks spending down per category', () => {
    const [venueRow, attireRow] = summarizeBudget([venue, attire], expenses, null).categories;
    expect(venueRow).toMatchObject({
      actual: 6000,
      paid: 2000,
      outstanding: 4000,
      remaining: 4000,
      status: 'partially_paid',
    });
    expect(attireRow).toMatchObject({ remaining: -500.5, status: 'paid' });
  });

  it('marks categories without expenses', () => {
    const [row] = summarizeBudget([makeCategory()], [], null).categories;
    expect(row?.status).toBe('no_spending');
  });
});

describe('contributionsByPayer', () => {
  it('totals what each person has actually paid', () => {
    expect(
      contributionsByPayer([
        makeExpense({ paidBy: 'bride', amount: 500, amountPaid: 200 }),
        makeExpense({ paidBy: 'bride', amount: 100, amountPaid: 100 }),
        makeExpense({ paidBy: 'groom', amount: 900, amountPaid: 0 }),
        makeExpense({ paidBy: 'shared', amount: 50.25, amountPaid: 50.25 }),
      ]),
    ).toEqual({ bride: 300, groom: 0, shared: 50.25 });
  });
});
