import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { fieldDescribedBy } from '@/utils/fieldDescribedBy';
import { Input } from '@/components/ui/Input';
import { getErrorMessage } from '@/lib/errors';
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/schemas/auth';

export function ForgotPasswordForm({
  onSubmit,
}: {
  onSubmit: (values: ForgotPasswordValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const [isSent, setIsSent] = useState(false);

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      setIsSent(true);
    } catch (error) {
      setError('root', { message: getErrorMessage(error) });
    }
  });

  if (isSent) {
    return (
      <Alert tone="success" title="Check your inbox">
        If an account exists for that email, we have sent a link to reset your password.
      </Alert>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
      <Field id="forgot-email" label="Email" error={errors.email?.message}>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          invalid={!!errors.email}
          aria-describedby={fieldDescribedBy('forgot-email', errors.email?.message)}
          {...register('email')}
        />
      </Field>
      <Button type="submit" fullWidth isLoading={isSubmitting}>
        Send reset link
      </Button>
    </form>
  );
}
