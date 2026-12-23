import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ExpenseForm } from '@/components/budget/ExpenseForm';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/States';
import { PAYER_LABELS, PAYMENT_STATUS_LABELS } from '@/constants/labels';
import { useBudgetMutations } from '@/hooks/useBudget';
import { useEditorState } from '@/hooks/useEditorState';
import { expenseToForm } from '@/schemas/budget';
import type { BudgetCategory, Expense } from '@/types/domain';
import { formatEventDate } from '@/utils/dates';
import { formatCurrency } from '@/utils/formatCurrency';

const STATUS_TONE = { unpaid: 'danger', partially_paid: 'champagne', paid: 'sage' } as const;

interface ExpensesSectionProps {
  weddingId: string;
  today: string;
  categories: readonly BudgetCategory[];
  expenses: readonly Expense[];
}

export function ExpensesSection({ weddingId, today, categories, expenses }: ExpensesSectionProps) {
  const mutations = useBudgetMutations(weddingId);
  const editor = useEditorState<Expense>();
  const [categoryFilter, setCategoryFilter] = useState('');
  const editingExpense = editor.editing === 'new' ? undefined : (editor.editing ?? undefined);
  const categoryName = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const visible = categoryFilter
    ? expenses.filter((expense) => expense.categoryId === categoryFilter)
    : expenses;
  const firstCategoryId = categories[0]?.id ?? '';

  return (
    <section aria-labelledby="expenses-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="expenses-heading" className="text-3xl">
          Expenses
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="expense-filter" className="sr-only">
            Filter by category
          </label>
          <Select
            id="expense-filter"
            className="w-auto"
            value={categoryFilter}
            options={[
              { value: '', label: 'All categories' },
              ...categories.map((category) => ({ value: category.id, label: category.name })),
            ]}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
            }}
          />
          <Button size="sm" onClick={editor.openCreate} disabled={categories.length === 0}>
            <Plus aria-hidden="true" className="size-4" />
            Add expense
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={expenses.length === 0 ? 'No expenses yet' : 'No expenses in this category'}
          description="Record deposits and payments to vendors as you make them."
        />
      ) : (
        <div className="rounded-(--radius-card) border border-line bg-white">
          <ul className="divide-y divide-line">
            {visible.map((expense) => {
              const overdue =
                expense.paymentStatus !== 'paid' && expense.dueDate !== null && expense.dueDate < today;
              return (
                <li
                  key={expense.id}
                  className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{expense.description}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {categoryName.get(expense.categoryId) ?? 'Uncategorised'} · Paid by{' '}
                      {PAYER_LABELS[expense.paidBy]}
                      {expense.dueDate && (
                        <span className={overdue ? 'font-medium text-danger' : ''}>
                          {' '}
                          · {overdue ? 'Overdue since' : 'Due'} {formatEventDate(expense.dueDate)}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="text-right">
                      <p className="tabular-nums">{formatCurrency(expense.amount)}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {formatCurrency(expense.amountPaid)} paid
                      </p>
                    </div>
                    <Badge tone={STATUS_TONE[expense.paymentStatus]}>
                      {PAYMENT_STATUS_LABELS[expense.paymentStatus]}
                    </Badge>
                    <div className="flex">
                      <button
                        type="button"
                        className="rounded-full p-2 text-ink-muted hover:bg-cream hover:text-ink"
                        onClick={() => {
                          editor.openEdit(expense);
                        }}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                        <span className="sr-only">Edit {expense.description}</span>
                      </button>
                      <button
                        type="button"
                        className="rounded-full p-2 text-ink-muted hover:bg-cream hover:text-ink"
                        onClick={() => {
                          editor.openDelete(expense);
                        }}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                        <span className="sr-only">Delete {expense.description}</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <Dialog
        open={editor.editing !== null}
        title={editingExpense ? 'Edit expense' : 'Add an expense'}
        onClose={editor.closeEditor}
      >
        <ExpenseForm
          key={editingExpense?.id ?? 'new'}
          categories={categories}
          defaultValues={expenseToForm(editingExpense, categoryFilter || firstCategoryId)}
          submitLabel={editingExpense ? 'Save expense' : 'Add expense'}
          onCancel={editor.closeEditor}
          onSubmit={async (input) => {
            if (editingExpense) await mutations.updateExpense.mutateAsync({ id: editingExpense.id, input });
            else await mutations.createExpense.mutateAsync(input);
            editor.closeEditor();
          }}
        />
      </Dialog>

      <ConfirmDialog
        open={editor.deleting !== null}
        title="Delete this expense?"
        message={`"${editor.deleting?.description ?? ''}" will be removed from your budget.`}
        confirmLabel="Delete expense"
        isPending={mutations.deleteExpense.isPending}
        error={mutations.deleteExpense.error}
        onClose={() => {
          mutations.deleteExpense.reset();
          editor.closeDelete();
        }}
        onConfirm={() => {
          if (editor.deleting)
            mutations.deleteExpense.mutate(editor.deleting.id, { onSuccess: editor.closeDelete });
        }}
      />
    </section>
  );
}
