import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CategoryForm } from '@/components/budget/CategoryForm';
import { CategoryBars } from '@/components/budget/CategoryBars';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardDescription, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { PAYMENT_STATUS_LABELS } from '@/constants/labels';
import { useBudgetMutations } from '@/hooks/useBudget';
import { useEditorState } from '@/hooks/useEditorState';
import { AppError } from '@/lib/errors';
import { categoryToForm } from '@/schemas/budget';
import type { BudgetCategory } from '@/types/domain';
import type { CategoryBreakdown } from '@/utils/budget';
import { formatCurrency } from '@/utils/formatCurrency';

const STATUS_TONE = {
  no_spending: 'neutral',
  unpaid: 'danger',
  partially_paid: 'champagne',
  paid: 'sage',
} as const;

interface CategoriesSectionProps {
  weddingId: string;
  breakdown: readonly CategoryBreakdown[];
}

export function CategoriesSection({ weddingId, breakdown }: CategoriesSectionProps) {
  const mutations = useBudgetMutations(weddingId);
  const editor = useEditorState<BudgetCategory>();
  const editingCategory = editor.editing === 'new' ? undefined : (editor.editing ?? undefined);
  const deleteError =
    mutations.deleteCategory.error instanceof AppError &&
    mutations.deleteCategory.error.code === 'invalid_input'
      ? new Error('Move or delete the expenses in this category first.')
      : mutations.deleteCategory.error;

  return (
    <section aria-labelledby="categories-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="categories-heading" className="text-3xl">
          Budget by category
        </h2>
        <Button variant="secondary" size="sm" onClick={editor.openCreate}>
          <Plus aria-hidden="true" className="size-4" />
          Add category
        </Button>
      </div>

      <Card>
        <CardTitle>Spending against estimates</CardTitle>
        <CardDescription>Budget allocation per category and what has been spent so far.</CardDescription>
        <div className="mt-5">
          <CategoryBars categories={breakdown} />
        </div>
      </Card>

      <div className="rounded-(--radius-card) border border-line bg-white">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <caption className="sr-only">
              Budget categories with estimated, actual, paid and outstanding amounts
            </caption>
            <thead className="border-b border-line text-left text-xs tracking-wide text-ink-muted uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Estimated
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Actual
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Paid
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Outstanding
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {breakdown.map((row) => (
                <tr key={row.category.id}>
                  <th scope="row" className="px-4 py-3 text-left font-medium">
                    {row.category.name}
                    {row.category.notes && (
                      <p className="mt-0.5 text-xs font-normal text-ink-muted">{row.category.notes}</p>
                    )}
                  </th>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatCurrency(row.category.estimatedAmount)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right tabular-nums ${row.remaining < 0 ? 'text-danger' : ''}`}
                  >
                    {formatCurrency(row.actual)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(row.paid)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(row.outstanding)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS_TONE[row.status]}>
                      {row.status === 'no_spending' ? 'No spending' : PAYMENT_STATUS_LABELS[row.status]}
                    </Badge>
                  </td>
                  <td className="px-2 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      className="rounded-full p-2 text-ink-muted hover:bg-cream hover:text-ink"
                      onClick={() => {
                        editor.openEdit(row.category);
                      }}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                      <span className="sr-only">Edit {row.category.name}</span>
                    </button>
                    <button
                      type="button"
                      className="rounded-full p-2 text-ink-muted hover:bg-cream hover:text-ink"
                      onClick={() => {
                        editor.openDelete(row.category);
                      }}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                      <span className="sr-only">Delete {row.category.name}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        open={editor.editing !== null}
        title={editingCategory ? `Edit ${editingCategory.name}` : 'Add a category'}
        onClose={editor.closeEditor}
      >
        <CategoryForm
          key={editingCategory?.id ?? 'new'}
          defaultValues={categoryToForm(editingCategory)}
          submitLabel={editingCategory ? 'Save category' : 'Add category'}
          onCancel={editor.closeEditor}
          onSubmit={async (input) => {
            if (editingCategory)
              await mutations.updateCategory.mutateAsync({ id: editingCategory.id, input });
            else await mutations.createCategory.mutateAsync(input);
            editor.closeEditor();
          }}
        />
      </Dialog>

      <ConfirmDialog
        open={editor.deleting !== null}
        title="Delete this category?"
        message={`"${editor.deleting?.name ?? ''}" will be removed. Categories that still have expenses cannot be deleted.`}
        confirmLabel="Delete category"
        isPending={mutations.deleteCategory.isPending}
        error={deleteError}
        onClose={() => {
          mutations.deleteCategory.reset();
          editor.closeDelete();
        }}
        onConfirm={() => {
          if (editor.deleting)
            mutations.deleteCategory.mutate(editor.deleting.id, { onSuccess: editor.closeDelete });
        }}
      />
    </section>
  );
}
