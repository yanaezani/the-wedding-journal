import { Link, useNavigate } from 'react-router';
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Alert } from '@/components/ui/Alert';
import { FullPageLoading } from '@/components/ui/States';
import { ROUTES } from '@/constants/app';
import { useAuth } from '@/hooks/useAuth';
import { updatePassword } from '@/services/authService';

export function ResetPasswordPage() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  if (isLoading) return <FullPageLoading />;

  return (
    <AuthLayout title="Choose a new password">
      {user ? (
        <ResetPasswordForm
          onSubmit={async ({ password }) => {
            await updatePassword(password);
            await navigate(ROUTES.app, { replace: true });
          }}
        />
      ) : (
        <Alert tone="error" title="This reset link is not valid">
          It may have expired or already been used.{' '}
          <Link to={ROUTES.forgotPassword} className="font-medium underline">
            Request a new link
          </Link>
          .
        </Alert>
      )}
    </AuthLayout>
  );
}
