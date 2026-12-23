import { PAYER_LABELS } from '@/constants/labels';
import type { Payer } from '@/types/domain';
import { formatCurrency } from '@/utils/formatCurrency';
import { percentOf, sumMoney } from '@/utils/money';

const SERIES: readonly { payer: Payer; swatch: string }[] = [
  { payer: 'bride', swatch: 'bg-chart-bride' },
  { payer: 'groom', swatch: 'bg-chart-groom' },
  { payer: 'shared', swatch: 'bg-chart-shared' },
];

/** Stacked bar of who has paid what, with a legend that doubles as the data table. */
export function ContributionChart({ totals }: { totals: Record<Payer, number> }) {
  const total = sumMoney(Object.values(totals));

  return (
    <figure className="flex flex-col gap-4">
      <figcaption className="sr-only">Amount paid by the bride, the groom and shared funds</figcaption>
      {total > 0 ? (
        <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full bg-cream" aria-hidden="true">
          {SERIES.filter(({ payer }) => totals[payer] > 0).map(({ payer, swatch }) => (
            <div
              key={payer}
              className={`${swatch} h-full first:rounded-l-full last:rounded-r-full`}
              style={{ width: `${percentOf(totals[payer], total)}%` }}
              title={`${PAYER_LABELS[payer]}: ${formatCurrency(totals[payer])}`}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-muted">No payments recorded yet.</p>
      )}
      <ul className="grid gap-2 sm:grid-cols-3">
        {SERIES.map(({ payer, swatch }) => (
          <li
            key={payer}
            className="flex items-center justify-between gap-2 rounded-xl bg-cream/50 px-3 py-2 text-sm"
          >
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className={`size-2.5 rounded-full ${swatch}`} />
              {PAYER_LABELS[payer]}
            </span>
            <span className="tabular-nums">
              {formatCurrency(totals[payer])}
              <span className="ml-1 text-xs text-ink-muted">({percentOf(totals[payer], total)}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
