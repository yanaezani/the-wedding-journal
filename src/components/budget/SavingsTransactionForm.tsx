import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormActions, MoneyField, TextField } from '@/components/ui/FormFields';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { getErrorMessage } from '@/lib/errors';
import {
  savingsTransactionSchema,
  type SavingsTransactionFormInput,
  type SavingsTransactionInput,
} from '@/schemas/budget';

const KIND_OPTIONS = [
  { value: 'deposit', label: 'Add savings' },
  { value: 'withdrawal', label: 'Withdraw' },
] as const;

interface SavingsTransactionFormProps {
  today: string;
  onSubmit: (values: SavingsTransactionInput) => Promise<void>;
  onCancel: () => void;
}

export function SavingsTransactionForm({ today, onSubmit, onCancel }: SavingsTransactionFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SavingsTransactionFormInput, unknown, SavingsTransactionInput>({
    resolver: zodResolver(savingsTransactionSchema),
    defaultValues: { kind: 'deposit', amount: '', transactionDate: today, note: '' },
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
      <Controller
        control={control}
        name="kind"
        render={({ field }) => (
          <SegmentedControl
            name="transaction-kind"
            legend="Type"
            options={KIND_OPTIONS}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyField
          id="transaction-amount"
          label="Amount (RM)"
          error={errors.amount?.message}
          {...register('amount')}
        />
        <TextField
          id="transaction-date"
          label="Date"
          type="date"
          error={errors.transactionDate?.message}
          {...register('transactionDate')}
        />
      </div>
      <TextField
        id="transaction-note"
        label="Note"
        optional
        error={errors.note?.message}
        {...register('note')}
      />
      <FormActions>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Save
        </Button>
      </FormActions>
    </form>
  );
}
