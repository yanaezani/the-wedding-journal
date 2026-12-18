import { Link } from 'react-router';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { ROUTES } from '@/constants/app';

export function NotFoundPage() {
  return (
    <AuthLayout title="Page not found" subtitle="This page does not exist or has moved.">
      <p className="text-center">
        <Link to={ROUTES.home} className="font-medium underline-offset-2 hover:underline">
          Return home
        </Link>
      </p>
    </AuthLayout>
  );
}
