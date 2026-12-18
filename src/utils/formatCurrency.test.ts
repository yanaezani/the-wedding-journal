import { describe, expect, it } from 'vitest';
import { formatCurrency } from '@/utils/formatCurrency';

describe('formatCurrency', () => {
  it('formats MYR with two decimals and thousands separators', () => {
    expect(formatCurrency(1500)).toBe('RM 1,500.00');
    expect(formatCurrency(1234567.891)).toBe('RM 1,234,567.89');
  });

  it('formats zero and negative amounts', () => {
    expect(formatCurrency(0)).toBe('RM 0.00');
    expect(formatCurrency(-250.5)).toBe('-RM 250.50');
  });

  it('accepts numeric strings returned by Postgres numeric columns', () => {
    expect(formatCurrency('2500.00')).toBe('RM 2,500.00');
  });

  it('returns an em dash for missing or invalid values', () => {
    expect(formatCurrency(null)).toBe('—');
    expect(formatCurrency(undefined)).toBe('—');
    expect(formatCurrency('')).toBe('—');
    expect(formatCurrency('abc')).toBe('—');
    expect(formatCurrency(Number.NaN)).toBe('—');
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe('—');
  });
});
