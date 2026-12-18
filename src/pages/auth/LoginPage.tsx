import { Link, useNavigate, useSearchParams } from 'react-router';
import { LoginForm } from '@/components/auth/LoginForm';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { ROUTES } from '@/constants/app';
import { signIn } from '@/services/authService';
import { safeRedirectPath, withNext } from '@/utils/redirect';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next');

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your wedding journal.">
      <LoginForm
        onSubmit={async (values) => {
          await signIn(values);
          await navigate(safeRedirectPath(next), { replace: true });
        }}
      />
      <div className="mt-6 flex flex-col items-center gap-2 text-sm text-ink-muted">
        <Link to={ROUTES.forgotPassword} className="underline-offset-2 hover:underline">
          Forgot your password?
        </Link>
        <p>
          New here?{' '}
          <Link
            to={withNext(ROUTES.register, next)}
            className="font-medium text-ink underline-offset-2 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
