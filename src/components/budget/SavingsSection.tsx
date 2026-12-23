import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { SavingsForm } from '@/components/budget/SavingsForm';
import { SavingsTransactionForm } from '@/components/budget/SavingsTransactionForm';
import { Button } from '@/components/ui/Button';
import { Card, CardDescription, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatTile } from '@/components/ui/StatTile';
import { useSavingsMutations } from '@/hooks/useSavings';
import { savingsToForm } from '@/schemas/budget';
import type { Savings, SavingsTransaction } from '@/types/domain';
import { formatEventDate } from '@/utils/dates';
import { formatCurrency } from '@/utils/formatCurrency';
import { percentOf } from '@/utils/money';
import { formatMonth, monthlySavingsHistory, summarizeSavings } from '@/utils/savings';

interface SavingsSectionProps {
  weddingId: string;
  today: string;
  savings: readonly Savings[];
  transactions: readonly SavingsTransaction[];
}

const roleLabel = (savings: Savings) =>
  savings.role === 'bride' ? "Bride's savings" : savings.role === 'groom' ? "Groom's savings" : 'Savings';

export function SavingsSection({ weddingId, today, savings, transactions }: SavingsSectionProps) {
  const mutations = useSavingsMutations(weddingId);
  const [editing, setEditing] = useState<Savings | null>(null);
  const [contributingTo, setContributingTo] = useState<Savings | null>(null);
  const [deleting, setDeleting] = useState<SavingsTransaction | null>(null);
  const summary = summarizeSavings(savings);
  const history = monthlySavingsHistory(transactions);
  const nameFor = (savingsId: string) => {
    const owner = savings.find((row) => row.id === savingsId);
    return owner ? owner.memberName || roleLabel(owner) : '';
  };

  return (
    <section aria-labelledby="savings-heading" className="flex flex-col gap-4">
      <h2 id="savings-heading" className="text-3xl">
        Savings
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Combined savings" value={formatCurrency(summary.combined)} emphasis />
        <StatTile label="Savings target" value={formatCurrency(summary.target)} />
        <StatTile label="Still to save" value={formatCurrency(summary.remaining)} />
        <StatTile
          label="Monthly plan"
          value={formatCurrency(summary.monthlyContribution)}
          hint="Both of you together"
        />
      </div>
      <ProgressBar value={summary.progressPercent} label="Savings progress" tone="sage" />
      <p className="-mt-2 text-sm text-ink-muted">{summary.progressPercent}% of your combined target</p>

      <div className="grid gap-4 md:grid-cols-2">
        {savings.map((row) => (
          <Card key={row.id}>
            <CardTitle>{roleLabel(row)}</CardTitle>
            <CardDescription>{row.memberName || 'Waiting for your partner to join'}</CardDescription>
            <p className="mt-4 font-serif text-4xl lining-nums tabular-nums">
              {formatCurrency(row.currentAmount)}
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              of {formatCurrency(row.targetAmount)} target · {formatCurrency(row.monthlyContribution)} a month
            </p>
            <div className="mt-3">
              <ProgressBar
                value={percentOf(row.currentAmount, row.targetAmount)}
                label={`${roleLabel(row)} progress`}
                tone="sage"
              />
            </div>
            {row.notes && <p className="mt-3 text-sm whitespace-pre-line text-ink-muted">{row.notes}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setContributingTo(row);
                }}
              >
                <Plus aria-hidden="true" className="size-4" />
                Record savings
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditing(row);
                }}
              >
                <Pencil aria-hidden="true" className="size-4" />
                Edit target
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <CardTitle>Monthly history</CardTitle>
        {history.length === 0 ? (
          <CardDescription>Recorded savings will be grouped by month here.</CardDescription>
        ) : (
          <div className="mt-4 flex flex-col gap-5">
            {history.map((month) => (
              <div key={month.month}>
                <div className="flex items-baseline justify-between border-b border-line pb-2">
                  <h3 className="font-sans text-sm font-medium">{formatMonth(month.month)}</h3>
                  <span className="text-sm tabular-nums">{formatCurrency(month.total)}</span>
                </div>
                <ul className="divide-y divide-line">
                  {transactions
                    .filter((transaction) => transaction.transactionDate.startsWith(month.month))
                    .map((transaction) => (
                      <li
                        key={transaction.id}
                        className="flex items-center justify-between gap-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate">
                            {nameFor(transaction.savingsId)}
                            {transaction.note && (
                              <span className="text-ink-muted"> · {transaction.note}</span>
                            )}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {formatEventDate(transaction.transactionDate)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className={`tabular-nums ${transaction.amount < 0 ? 'text-danger' : ''}`}>
                            {formatCurrency(transaction.amount)}
                          </span>
                          <button
                            type="button"
                            className="rounded-full p-2 text-ink-muted hover:bg-cream hover:text-ink"
                            onClick={() => {
                              setDeleting(transaction);
                            }}
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                            <span className="sr-only">Delete this entry</span>
                          </button>
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Dialog
        open={editing !== null}
        title={editing ? roleLabel(editing) : ''}
        onClose={() => {
          setEditing(null);
        }}
      >
        {editing && (
          <SavingsForm
            key={editing.id}
            defaultValues={savingsToForm(editing)}
            onCancel={() => {
              setEditing(null);
            }}
            onSubmit={async (input) => {
              await mutations.updateSavings.mutateAsync({ id: editing.id, input });
              setEditing(null);
            }}
          />
        )}
      </Dialog>

      <Dialog
        open={contributingTo !== null}
        title="Record savings"
        description={contributingTo ? roleLabel(contributingTo) : ''}
        onClose={() => {
          setContributingTo(null);
        }}
      >
        {contributingTo && (
          <SavingsTransactionForm
            today={today}
            onCancel={() => {
              setContributingTo(null);
            }}
            onSubmit={async (input) => {
              await mutations.addTransaction.mutateAsync({ savingsId: contributingTo.id, input });
              setContributingTo(null);
            }}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this savings entry?"
        message={`${formatCurrency(deleting?.amount ?? 0)} will be removed and the balance recalculated.`}
        confirmLabel="Delete entry"
        isPending={mutations.deleteTransaction.isPending}
        error={mutations.deleteTransaction.error}
        onClose={() => {
          mutations.deleteTransaction.reset();
          setDeleting(null);
        }}
        onConfirm={() => {
          if (deleting)
            mutations.deleteTransaction.mutate(deleting.id, {
              onSuccess: () => {
                setDeleting(null);
              },
            });
        }}
      />
    </section>
  );
}
