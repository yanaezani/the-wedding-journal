import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormActions, MoneyField, TextareaField, TextField } from '@/components/ui/FormFields';
import { getErrorMessage } from '@/lib/errors';
import {
  budgetCategorySchema,
  type BudgetCategoryFormInput,
  type BudgetCategoryInput,
} from '@/schemas/budget';

interface CategoryFormProps {
  defaultValues: BudgetCategoryFormInput;
  submitLabel: string;
  onSubmit: (values: BudgetCategoryInput) => Promise<void>;
  onCancel: () => void;
}

export function CategoryForm({ defaultValues, submitLabel, onSubmit, onCancel }: CategoryFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BudgetCategoryFormInput, unknown, BudgetCategoryInput>({
    resolver: zodResolver(budgetCategorySchema),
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
        id="category-name"
        label="Category name"
        error={errors.name?.message}
        {...register('name')}
      />
      <MoneyField
        id="category-estimate"
        label="Estimated budget (RM)"
        error={errors.estimatedAmount?.message}
        {...register('estimatedAmount')}
      />
      <TextareaField
        id="category-notes"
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
