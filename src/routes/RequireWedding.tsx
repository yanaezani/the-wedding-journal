import { Navigate, Outlet } from 'react-router';
import { ErrorState, FullPageLoading } from '@/components/ui/States';
import { ROUTES } from '@/constants/app';
import { WorkspaceContext } from '@/contexts/workspaceContext';
import { useWorkspaceQuery } from '@/hooks/useWorkspace';

/** Loads the signed-in user's wedding; sends users without one to onboarding. */
export function RequireWedding() {
  const workspace = useWorkspaceQuery();

  if (workspace.isPending) return <FullPageLoading />;
  if (workspace.isError) {
    return (
      <div className="mx-auto max-w-md p-6">
        <ErrorState error={workspace.error} onRetry={() => void workspace.refetch()} />
      </div>
    );
  }
  if (!workspace.data) return <Navigate to={ROUTES.onboarding} replace />;

  return (
    <WorkspaceContext value={workspace.data}>
      <Outlet />
    </WorkspaceContext>
  );
}
