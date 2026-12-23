import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormActions, MoneyField, SelectField, TextareaField, TextField } from '@/components/ui/FormFields';
import { PAYER_LABELS, PAYMENT_METHOD_LABELS, toOptions } from '@/constants/labels';
import { getErrorMessage } from '@/lib/errors';
import { expenseSchema, type ExpenseFormInput, type ExpenseInput } from '@/schemas/budget';
import type { BudgetCategory } from '@/types/domain';

interface ExpenseFormProps {
  categories: readonly BudgetCategory[];
  defaultValues: ExpenseFormInput;
  submitLabel: string;
  onSubmit: (values: ExpenseInput) => Promise<void>;
  onCancel: () => void;
}

const METHOD_OPTIONS = [{ value: '', label: 'Not specified' }, ...toOptions(PAYMENT_METHOD_LABELS)];

export function ExpenseForm({
  categories,
  defaultValues,
  submitLabel,
  onSubmit,
  onCancel,
}: ExpenseFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormInput, unknown, ExpenseInput>({
    resolver: zodResolver(expenseSchema),
    defaultValues,
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      setError('root', { message: getErrorMessage(error) });
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
      <TextField
        id="expense-description"
        label="Description"
        error={errors.description?.message}
        {...register('description')}
      />
      <SelectField
        id="expense-category"
        label="Category"
        options={categories.map((category) => ({ value: category.id, label: category.name }))}
        error={errors.categoryId?.message}
        {...register('categoryId')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyField
          id="expense-amount"
          label="Total amount (RM)"
          error={errors.amount?.message}
          {...register('amount')}
        />
        <MoneyField
          id="expense-paid"
          label="Amount paid so far (RM)"
          error={errors.amountPaid?.message}
          {...register('amountPaid')}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="expense-due"
          label="Payment due"
          type="date"
          optional
          hint="Shows up in upcoming payment deadlines."
          error={errors.dueDate?.message}
          {...register('dueDate')}
        />
        <TextField
          id="expense-paid-on"
          label="Paid on"
          type="date"
          optional
          error={errors.paymentDate?.message}
          {...register('paymentDate')}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="expense-paid-by"
          label="Paid by"
          options={toOptions(PAYER_LABELS)}
          {...register('paidBy')}
        />
        <SelectField
          id="expense-method"
          label="Payment method"
          options={METHOD_OPTIONS}
          {...register('paymentMethod')}
        />
      </div>
      <TextareaField
        id="expense-notes"
        label="Notes"
        optional
        error={errors.notes?.message}
        {...register('notes')}
      />
      <FormActions>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </FormActions>
    </form>
  );
}
