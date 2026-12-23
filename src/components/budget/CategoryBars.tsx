import type { CategoryBreakdown } from '@/utils/budget';
import { formatCurrency } from '@/utils/formatCurrency';
import { percentOf } from '@/utils/money';

interface CategoryBarsProps {
  categories: readonly CategoryBreakdown[];
}

/**
 * Spending against each category's estimate. The pale track is the estimate,
 * the dark bar is actual spending; over-budget categories are flagged in text.
 */
export function CategoryBars({ categories }: CategoryBarsProps) {
  const rows = categories.filter((row) => row.category.estimatedAmount > 0 || row.actual > 0);
  const scale = Math.max(1, ...rows.map((row) => Math.max(row.category.estimatedAmount, row.actual)));

  if (rows.length === 0) {
    return <p className="text-sm text-ink-muted">Add estimates to your categories to see the allocation.</p>;
  }

  return (
    <figure>
      <figcaption className="sr-only">Estimated budget and actual spending by category</figcaption>
      <ul className="flex flex-col gap-3">
        {rows.map(({ category, actual, remaining }) => {
          const over = remaining < 0;
          return (
            <li
              key={category.id}
              className="grid grid-cols-[minmax(0,8rem)_1fr] items-center gap-3 sm:grid-cols-[12rem_1fr_9rem]"
            >
              <span className="truncate text-sm" title={category.name}>
                {category.name}
              </span>
              <div
                className="relative h-3 rounded-full bg-cream"
                title={`${category.name}: ${formatCurrency(actual)} of ${formatCurrency(category.estimatedAmount)}`}
              >
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-champagne/70"
                  style={{ width: `${percentOf(category.estimatedAmount, scale)}%` }}
                />
                <div
                  className={`absolute inset-y-0.5 left-0 rounded-full ${over ? 'bg-danger' : 'bg-ink'}`}
                  style={{ width: `${percentOf(actual, scale)}%` }}
                />
              </div>
              <span className="col-span-2 text-xs text-ink-muted tabular-nums sm:col-span-1 sm:text-right">
                {formatCurrency(actual)} / {formatCurrency(category.estimatedAmount)}
                {over && <span className="ml-1 font-medium text-danger">over</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex gap-4 text-xs text-ink-muted" aria-hidden="true">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-champagne/70" /> Estimated
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-ink" /> Spent
        </span>
      </div>
    </figure>
  );
}
