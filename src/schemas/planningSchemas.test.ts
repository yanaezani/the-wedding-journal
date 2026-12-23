import { describe, expect, it } from 'vitest';
import { budgetTargetSchema, expenseSchema, savingsTransactionSchema } from '@/schemas/budget';
import { eventSchema, eventToForm } from '@/schemas/event';
import { EMPTY_GUEST_FORM, guestSchema } from '@/schemas/guest';

const validExpense = {
  description: 'Deposit',
  categoryId: 'category-1',
  amount: '1,500.50',
  amountPaid: '500',
  dueDate: '',
  paymentDate: '2026-02-01',
  paidBy: 'groom',
  paymentMethod: '',
  notes: '',
} as const;

describe('expenseSchema', () => {
  it('parses money and optional dates', () => {
    expect(expenseSchema.parse(validExpense)).toMatchObject({
      amount: 1500.5,
      amountPaid: 500,
      dueDate: null,
      paymentDate: '2026-02-01',
    });
  });

  it('rejects paying more than the total', () => {
    const result = expenseSchema.safeParse({ ...validExpense, amountPaid: '2000' });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['amountPaid']);
  });

  it('rejects malformed amounts and dates', () => {
    expect(expenseSchema.safeParse({ ...validExpense, amount: '-1' }).success).toBe(false);
    expect(expenseSchema.safeParse({ ...validExpense, dueDate: '2026-02-30' }).success).toBe(false);
  });
});

describe('savingsTransactionSchema', () => {
  it('requires a positive amount', () => {
    const base = { kind: 'deposit', transactionDate: '2026-01-01', note: '' } as const;
    expect(savingsTransactionSchema.safeParse({ ...base, amount: '0' }).success).toBe(false);
    expect(savingsTransactionSchema.parse({ ...base, amount: '250' }).amount).toBe(250);
  });
});

describe('budgetTargetSchema', () => {
  it('treats an empty target as none', () => {
    expect(budgetTargetSchema.parse({ budgetTarget: '' }).budgetTarget).toBeNull();
    expect(budgetTargetSchema.parse({ budgetTarget: '50000' }).budgetTarget).toBe(50000);
  });
});

describe('guestSchema', () => {
  it('accepts a minimal guest and coerces companions', () => {
    expect(guestSchema.parse({ ...EMPTY_GUEST_FORM, fullName: ' Guest ', companions: '3' })).toMatchObject({
      fullName: 'Guest',
      companions: 3,
    });
  });

  it('validates phone, email and companion count', () => {
    const base = { ...EMPTY_GUEST_FORM, fullName: 'Guest' };
    expect(guestSchema.safeParse({ ...base, phone: 'call me' }).success).toBe(false);
    expect(guestSchema.safeParse({ ...base, email: 'nope' }).success).toBe(false);
    expect(guestSchema.safeParse({ ...base, companions: '-1' }).success).toBe(false);
    expect(guestSchema.safeParse({ ...base, companions: '1.5' }).success).toBe(false);
  });
});

describe('eventSchema', () => {
  const base = { ...eventToForm(), name: 'Nikah' };

  it('converts empty optional fields to null', () => {
    expect(eventSchema.parse(base)).toMatchObject({
      eventDate: null,
      startTime: null,
      mapsUrl: null,
      expectedGuests: null,
      estimatedBudget: null,
    });
  });

  it('requires the end time after the start time', () => {
    const result = eventSchema.safeParse({ ...base, startTime: '14:00', endTime: '11:00' });
    expect(result.error?.issues[0]?.path).toEqual(['endTime']);
  });

  it('only accepts https map links', () => {
    expect(eventSchema.safeParse({ ...base, mapsUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(eventSchema.safeParse({ ...base, mapsUrl: 'http://maps.example.test' }).success).toBe(false);
    expect(eventSchema.parse({ ...base, mapsUrl: 'https://maps.example.test/x' }).mapsUrl).toBe(
      'https://maps.example.test/x',
    );
  });
});
