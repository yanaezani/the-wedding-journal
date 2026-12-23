import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { BudgetTargetForm } from '@/components/budget/BudgetTargetForm';
import { CategoriesSection } from '@/components/budget/CategoriesSection';
import { ContributionChart } from '@/components/budget/ContributionChart';
import { ExpensesSection } from '@/components/budget/ExpensesSection';
import { SavingsSection } from '@/components/budget/SavingsSection';
import { Button } from '@/components/ui/Button';
import { Card, CardDescription, CardTitle } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatTile } from '@/components/ui/StatTile';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { useBudgetCategories, useBudgetMutations, useExpenses } from '@/hooks/useBudget';
import { useCurrentWorkspace } from '@/hooks/useCurrentWorkspace';
import { useSavings, useSavingsTransactions } from '@/hooks/useSavings';
import { contributionsByPayer, summarizeBudget } from '@/utils/budget';
import { todayInTimeZone } from '@/utils/dates';
import { formatCurrency } from '@/utils/formatCurrency';
import { moneyToInput, percentOf } from '@/utils/money';

export function BudgetPage() {
  const { wedding, members } = useCurrentWorkspace();
  const categories = useBudgetCategories(wedding.id);
  const expenses = useExpenses(wedding.id);
  const savings = useSavings(wedding.id, members);
  const transactions = useSavingsTransactions(wedding.id);
  const mutations = useBudgetMutations(wedding.id);
  const [editingTarget, setEditingTarget] = useState(false);
  const today = todayInTimeZone(wedding.timezone);

  const queries = [categories, expenses, savings, transactions];
  const failed = queries.find((query) => query.isError);

  const header = (
    <PageHeader
      title="Budget & Savings"
      description="Your combined budget, what each of you has saved, and every payment along the way. All amounts in RM."
    />
  );

  if (failed) {
    return (
      <div className="flex flex-col gap-8">
        {header}
        <ErrorState
          error={failed.error}
          onRetry={() => {
            for (const query of queries) void query.refetch();
          }}
        />
      </div>
    );
  }

  if (!categories.data || !expenses.data || !savings.data || !transactions.data) {
    return (
      <div className="flex flex-col gap-8">
        {header}
        <LoadingState label="Loading your budget…" />
      </div>
    );
  }

  const summary = summarizeBudget(categories.data, expenses.data, wedding.budgetTarget);

  return (
    <div className="flex flex-col gap-10">
      {header}

      <section aria-labelledby="overview-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="overview-heading" className="text-3xl">
            Budget overview
          </h2>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingTarget(true);
            }}
          >
            <Pencil aria-hidden="true" className="size-4" />
            {wedding.budgetTarget === null ? 'Set total budget' : 'Edit total budget'}
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile
            label="Total budget"
            value={formatCurrency(summary.totalBudget)}
            hint={wedding.budgetTarget === null ? 'Sum of category estimates' : 'Your overall target'}
            emphasis
          />
          <StatTile label="Spent (committed)" value={formatCurrency(summary.actual)} />
          <StatTile
            label="Paid so far"
            value={formatCurrency(summary.paid)}
            hint={`${formatCurrency(summary.outstanding)} outstanding`}
          />
          <StatTile
            label={summary.remaining < 0 ? 'Over budget' : 'Remaining'}
            value={formatCurrency(Math.abs(summary.remaining))}
          />
        </div>
        <ProgressBar
          value={percentOf(summary.actual, summary.totalBudget)}
          label="Share of the budget committed"
          tone={summary.remaining < 0 ? 'danger' : 'ink'}
        />
        <p className="-mt-2 text-sm text-ink-muted">
          {percentOf(summary.actual, summary.totalBudget)}% of your total budget is committed.
        </p>
        <Card>
          <CardTitle>Who has paid</CardTitle>
          <CardDescription>Payments recorded against expenses, by payer.</CardDescription>
          <div className="mt-5">
            <ContributionChart totals={contributionsByPayer(expenses.data)} />
          </div>
        </Card>
      </section>

      <SavingsSection
        weddingId={wedding.id}
        today={today}
        savings={savings.data}
        transactions={transactions.data}
      />
      <CategoriesSection weddingId={wedding.id} breakdown={summary.categories} />
      <ExpensesSection
        weddingId={wedding.id}
        today={today}
        categories={categories.data}
        expenses={expenses.data}
      />

      <Dialog
        open={editingTarget}
        title="Total wedding budget"
        onClose={() => {
          setEditingTarget(false);
        }}
      >
        <BudgetTargetForm
          defaultValues={{
            budgetTarget: wedding.budgetTarget === null ? '' : moneyToInput(wedding.budgetTarget),
          }}
          onCancel={() => {
            setEditingTarget(false);
          }}
          onSubmit={async (budgetTarget) => {
            await mutations.updateBudgetTarget.mutateAsync(budgetTarget);
            setEditingTarget(false);
          }}
        />
      </Dialog>
    </div>
  );
}
