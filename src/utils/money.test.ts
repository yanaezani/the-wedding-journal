import { describe, expect, it } from 'vitest';
import { isMoneyString, moneyToInput, parseMoney, percentOf, sumMoney } from '@/utils/money';

describe('money helpers', () => {
  it.each(['0', '1500', '1500.5', '1500.50', '1,500.50', ' 20 '])('accepts %s', (value) => {
    expect(isMoneyString(value)).toBe(true);
  });

  it.each(['', '-5', '1.234', 'abc', '1e5', '12345678901'])('rejects %s', (value) => {
    expect(isMoneyString(value)).toBe(false);
  });

  it('parses money strings and treats empty as null', () => {
    expect(parseMoney('1,234.56')).toBe(1234.56);
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('bad')).toBeNull();
  });

  it('round-trips form values', () => {
    expect(moneyToInput(1500.5)).toBe('1500.5');
    expect(moneyToInput(null)).toBe('');
  });

  it('sums without floating point drift', () => {
    expect(sumMoney([0.1, 0.2])).toBe(0.3);
    expect(sumMoney([100, -30.55])).toBe(69.45);
    expect(sumMoney([])).toBe(0);
  });

  it('computes a clamped percentage that is safe for zero totals', () => {
    expect(percentOf(25, 100)).toBe(25);
    expect(percentOf(150, 100)).toBe(100);
    expect(percentOf(-5, 100)).toBe(0);
    expect(percentOf(10, 0)).toBe(0);
  });
});
