import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { fieldDescribedBy } from '@/utils/fieldDescribedBy';
import { Input } from '@/components/ui/Input';
import { PASSWORD_MIN_LENGTH } from '@/constants/app';
import { getErrorMessage } from '@/lib/errors';
import { registerSchema, type RegisterValues } from '@/schemas/auth';

const PASSWORD_HINT = `At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`;

export function RegisterForm({ onSubmit }: { onSubmit: (values: RegisterValues) => Promise<void> }) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '', confirmPassword: '' },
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
      <Field id="register-name" label="Your name" error={errors.displayName?.message}>
        <Input
          id="register-name"
          autoComplete="name"
          invalid={!!errors.displayName}
          aria-describedby={fieldDescribedBy('register-name', errors.displayName?.message)}
          {...register('displayName')}
        />
      </Field>
      <Field id="register-email" label="Email" error={errors.email?.message}>
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          invalid={!!errors.email}
          aria-describedby={fieldDescribedBy('register-email', errors.email?.message)}
          {...register('email')}
        />
      </Field>
      <Field id="register-password" label="Password" error={errors.password?.message} hint={PASSWORD_HINT}>
        <Input
          id="register-password"
          type="password"
          autoComplete="new-password"
          invalid={!!errors.password}
          aria-describedby={fieldDescribedBy('register-password', errors.password?.message, PASSWORD_HINT)}
          {...register('password')}
        />
      </Field>
      <Field id="register-confirm" label="Confirm password" error={errors.confirmPassword?.message}>
        <Input
          id="register-confirm"
          type="password"
          autoComplete="new-password"
          invalid={!!errors.confirmPassword}
          aria-describedby={fieldDescribedBy('register-confirm', errors.confirmPassword?.message)}
          {...register('confirmPassword')}
        />
      </Field>
      <Button type="submit" fullWidth isLoading={isSubmitting}>
        Create account
      </Button>
    </form>
  );
}
