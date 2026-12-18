import { Link, Navigate } from 'react-router';
import { Logo } from '@/components/ui/Logo';
import { FullPageLoading } from '@/components/ui/States';
import { APP_TAGLINE, ROUTES } from '@/constants/app';
import { useAuth } from '@/hooks/useAuth';

export function LandingPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <FullPageLoading />;
  if (user) return <Navigate to={ROUTES.app} replace />;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-6 text-center">
      <Logo />
      <h1 className="mt-10 max-w-xl text-5xl leading-tight sm:text-6xl">{APP_TAGLINE}</h1>
      <p className="mt-4 max-w-md text-ink-muted">
        A private wedding journal for the two of you: milestones, savings, guests and every little detail in
        one shared place.
      </p>
      <div className="mt-10 flex w-full max-w-xs flex-col gap-3">
        <Link
          to={ROUTES.register}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 font-medium text-ivory hover:bg-ink/90"
        >
          Begin your journal
        </Link>
        <Link
          to={ROUTES.login}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-white px-5 font-medium text-ink hover:border-champagne"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
