import { DEFAULT_CURRENCY, DEFAULT_LOCALE } from '@/constants/app';

const formatters = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string): Intl.NumberFormat {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat(DEFAULT_LOCALE, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(currency, formatter);
  }
  return formatter;
}

/**
 * Formats money for display, e.g. 1500 -> "RM 1,500.00".
 * Returns an em dash for missing or invalid amounts so the UI never shows "NaN".
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  currency = DEFAULT_CURRENCY,
): string {
  if (amount === null || amount === undefined || amount === '') return '—';
  const value = typeof amount === 'string' ? Number(amount) : amount;
  if (!Number.isFinite(value)) return '—';
  // Intl uses a non-breaking space after "RM"; normalise for consistent rendering and tests.
  return getFormatter(currency)
    .format(value)
    .replace(/\u00a0/g, ' ');
}
