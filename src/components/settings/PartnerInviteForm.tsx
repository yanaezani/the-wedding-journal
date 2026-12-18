import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { fieldDescribedBy } from '@/utils/fieldDescribedBy';
import { Input } from '@/components/ui/Input';
import { getErrorMessage } from '@/lib/errors';
import { partnerInvitationSchema, type PartnerInvitationValues } from '@/schemas/invitation';

interface PartnerInviteFormProps {
  submitLabel: string;
  onSubmit: (values: PartnerInvitationValues) => Promise<void>;
}

export function PartnerInviteForm({ submitLabel, onSubmit }: PartnerInviteFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PartnerInvitationValues>({
    resolver: zodResolver(partnerInvitationSchema),
    defaultValues: { email: '' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      reset();
    } catch (error) {
      setError('root', { message: getErrorMessage(error) });
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="flex-1">
        <Field id="partner-email" label="Partner's email" error={errors.email?.message}>
          <Input
            id="partner-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            invalid={!!errors.email}
            aria-describedby={fieldDescribedBy('partner-email', errors.email?.message)}
            {...register('email')}
          />
        </Field>
        {errors.root?.message && (
          <div className="mt-3">
            <Alert tone="error">{errors.root.message}</Alert>
          </div>
        )}
      </div>
      <Button type="submit" isLoading={isSubmitting} className="sm:mt-7">
        {submitLabel}
      </Button>
    </form>
  );
}
