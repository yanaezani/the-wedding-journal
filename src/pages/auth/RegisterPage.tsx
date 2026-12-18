import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Alert } from '@/components/ui/Alert';
import { ROUTES } from '@/constants/app';
import { signUp } from '@/services/authService';
import { safeRedirectPath, withNext } from '@/utils/redirect';

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next');
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  if (confirmationEmail) {
    return (
      <AuthLayout title="Check your inbox">
        <Alert tone="success" title="One more step">
          We sent a confirmation link to <strong className="break-all">{confirmationEmail}</strong>. Open it
          on any device to finish creating your account.
        </Alert>
        <p className="mt-6 text-center text-sm text-ink-muted">
          Already confirmed?{' '}
          <Link
            to={withNext(ROUTES.login, next)}
            className="font-medium text-ink underline-offset-2 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Begin your journal"
      subtitle="Create your account. Your partner can join you afterwards."
    >
      <RegisterForm
        onSubmit={async (values) => {
          const result = await signUp(values, next);
          if (result.signedIn) {
            await navigate(safeRedirectPath(next, ROUTES.onboarding), { replace: true });
          } else {
            setConfirmationEmail(values.email);
          }
        }}
      />
      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{' '}
        <Link
          to={withNext(ROUTES.login, next)}
          className="font-medium text-ink underline-offset-2 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
