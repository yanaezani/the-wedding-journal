import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormActions, MoneyField, TextareaField } from '@/components/ui/FormFields';
import { getErrorMessage } from '@/lib/errors';
import { savingsSchema, type SavingsFormInput, type SavingsInput } from '@/schemas/budget';

interface SavingsFormProps {
  defaultValues: SavingsFormInput;
  onSubmit: (values: SavingsInput) => Promise<void>;
  onCancel: () => void;
}

export function SavingsForm({ defaultValues, onSubmit, onCancel }: SavingsFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SavingsFormInput, unknown, SavingsInput>({
    resolver: zodResolver(savingsSchema),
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
      <MoneyField
        id="savings-opening"
        label="Starting savings (RM)"
        hint="What you had saved before tracking monthly contributions here."
        error={errors.openingBalance?.message}
        {...register('openingBalance')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyField
          id="savings-monthly"
          label="Planned monthly contribution (RM)"
          error={errors.monthlyContribution?.message}
          {...register('monthlyContribution')}
        />
        <MoneyField
          id="savings-target"
          label="Savings target (RM)"
          error={errors.targetAmount?.message}
          {...register('targetAmount')}
        />
      </div>
      <TextareaField
        id="savings-notes"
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
          Save savings
        </Button>
      </FormActions>
    </form>
  );
}
