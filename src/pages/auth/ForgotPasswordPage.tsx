import { Link } from 'react-router';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { ROUTES } from '@/constants/app';
import { requestPasswordReset } from '@/services/authService';

export function ForgotPasswordPage() {
  return (
    <AuthLayout title="Reset password" subtitle="We will email you a link to choose a new password.">
      <ForgotPasswordForm onSubmit={({ email }) => requestPasswordReset(email)} />
      <p className="mt-6 text-center text-sm">
        <Link to={ROUTES.login} className="text-ink-muted underline-offset-2 hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
