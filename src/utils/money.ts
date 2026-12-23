const MONEY_PATTERN = /^\d{1,10}(\.\d{1,2})?$/;

/** True for a non-negative amount with at most two decimals, e.g. "1500" or "1500.50". Commas are allowed. */
export function isMoneyString(value: string): boolean {
  return MONEY_PATTERN.test(value.trim().replace(/,/g, ''));
}

/** Parses a validated money string; empty input becomes null. */
export function parseMoney(value: string): number | null {
  const cleaned = value.trim().replace(/,/g, '');
  if (cleaned === '') return null;
  if (!MONEY_PATTERN.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100) / 100;
}

/** Number -> form string ("" for null), without thousands separators. */
export function moneyToInput(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

/** Adds money values without floating point drift. */
export function sumMoney(values: readonly number[]): number {
  return Math.round(values.reduce((total, value) => total + Math.round(value * 100), 0)) / 100;
}

/** Percentage 0-100 (rounded), safe for zero or negative totals. */
export function percentOf(part: number, total: number): number {
  if (!(total > 0) || !Number.isFinite(part)) return 0;
  return Math.min(100, Math.max(0, Math.round((part / total) * 100)));
}
