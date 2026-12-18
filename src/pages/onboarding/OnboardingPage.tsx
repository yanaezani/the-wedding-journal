import { Navigate, useNavigate } from 'react-router';
import { CreateWeddingForm } from '@/components/onboarding/CreateWeddingForm';
import { Logo } from '@/components/ui/Logo';
import { ErrorState, FullPageLoading } from '@/components/ui/States';
import { ROUTES } from '@/constants/app';
import { useAuth } from '@/hooks/useAuth';
import { useCreateWedding, useWorkspaceQuery } from '@/hooks/useWorkspace';

function readDisplayName(metadata: Record<string, unknown> | undefined): string {
  const value = metadata?.display_name;
  return typeof value === 'string' ? value : '';
}

export function OnboardingPage() {
  const { user } = useAuth();
  const workspace = useWorkspaceQuery();
  const createWedding = useCreateWedding();
  const navigate = useNavigate();

  if (workspace.isPending) return <FullPageLoading />;
  if (workspace.data) return <Navigate to={ROUTES.app} replace />;

  return (
    <div className="min-h-dvh bg-ivory px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <Logo />
          <h1 className="mt-8 text-4xl sm:text-5xl">Let&rsquo;s begin your journal</h1>
          <p className="mt-3 text-ink-muted">
            A private space for the two of you, from Tunang to Nikah to Majlis.
          </p>
        </div>
        <div className="mt-10 rounded-(--radius-card) border border-line bg-white p-6 sm:p-8">
          {workspace.isError ? (
            <ErrorState error={workspace.error} onRetry={() => void workspace.refetch()} />
          ) : (
            <CreateWeddingForm
              defaultDisplayName={readDisplayName(user?.user_metadata)}
              onSubmit={async (values) => {
                await createWedding.mutateAsync(values);
                await navigate(ROUTES.app, { replace: true });
              }}
            />
          )}
        </div>
        <p className="mt-6 text-center text-sm text-ink-muted">
          Invited by your partner? Open the link from their invitation instead.
        </p>
      </div>
    </div>
  );
}
