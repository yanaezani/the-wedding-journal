import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormActions, MoneyField } from '@/components/ui/FormFields';
import { getErrorMessage } from '@/lib/errors';
import { budgetTargetSchema, type BudgetTargetFormInput } from '@/schemas/budget';

interface BudgetTargetFormProps {
  defaultValues: BudgetTargetFormInput;
  onSubmit: (budgetTarget: number | null) => Promise<void>;
  onCancel: () => void;
}

export function BudgetTargetForm({ defaultValues, onSubmit, onCancel }: BudgetTargetFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BudgetTargetFormInput, unknown, { budgetTarget: number | null }>({
    resolver: zodResolver(budgetTargetSchema),
    defaultValues,
  });

  const submit = handleSubmit(async ({ budgetTarget }) => {
    try {
      await onSubmit(budgetTarget);
    } catch (error) {
      setError('root', { message: getErrorMessage(error) });
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
      <MoneyField
        id="budget-target"
        label="Total wedding budget (RM)"
        optional
        hint="Leave empty to use the sum of your category estimates."
        error={errors.budgetTarget?.message}
        {...register('budgetTarget')}
      />
      <FormActions>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Save budget
        </Button>
      </FormActions>
    </form>
  );
}
