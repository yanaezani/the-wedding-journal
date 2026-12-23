import { Link } from 'react-router';
import { Card, CardTitle } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ROUTES } from '@/constants/app';
import type { BudgetSummary } from '@/utils/budget';
import { formatCurrency } from '@/utils/formatCurrency';
import { percentOf } from '@/utils/money';
import type { SavingsSummary } from '@/utils/savings';

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className={strong ? 'font-serif text-xl lining-nums tabular-nums' : 'tabular-nums'}>{value}</dd>
    </div>
  );
}

export function FinanceSummaryCard({ budget, savings }: { budget: BudgetSummary; savings: SavingsSummary }) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <CardTitle>Money</CardTitle>
        <Link to={ROUTES.budget} className="text-sm underline-offset-4 hover:underline">
          Open budget
        </Link>
      </div>
      <dl className="divide-y divide-line">
        <Row label="Total budget" value={formatCurrency(budget.totalBudget)} strong />
        <Row label="Spent (committed)" value={formatCurrency(budget.actual)} />
        <Row
          label={budget.remaining < 0 ? 'Over budget' : 'Remaining budget'}
          value={formatCurrency(Math.abs(budget.remaining))}
        />
        <Row label="Combined savings" value={formatCurrency(savings.combined)} strong />
        <Row label="Bride's savings" value={formatCurrency(savings.bride)} />
        <Row label="Groom's savings" value={formatCurrency(savings.groom)} />
      </dl>
      <div className="flex flex-col gap-1.5">
        <ProgressBar
          value={percentOf(savings.combined, savings.target)}
          label="Savings progress"
          tone="sage"
        />
        <p className="text-xs text-ink-muted">
          {percentOf(savings.combined, savings.target)}% of your {formatCurrency(savings.target)} savings
          target
        </p>
      </div>
    </Card>
  );
}
