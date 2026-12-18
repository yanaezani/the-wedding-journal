import { Link, useNavigate, useParams } from 'react-router';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { ROUTES } from '@/constants/app';
import { useAuth } from '@/hooks/useAuth';
import { useAcceptInvitation, useInvitationPreview } from '@/hooks/usePartnerInvitations';
import { useSignOut } from '@/hooks/useSignOut';
import { getErrorMessage, toAppError } from '@/lib/errors';
import { withNext } from '@/utils/redirect';

const UNAVAILABLE_MESSAGES = {
  accepted: 'This invitation has already been accepted.',
  revoked: 'This invitation was cancelled. Ask your partner to send a new one.',
  expired: 'This invitation has expired. Ask your partner to send a new one.',
} as const;

export function JoinWeddingPage() {
  const { token = '' } = useParams();
  const { user, isLoading: isAuthLoading } = useAuth();
  const preview = useInvitationPreview(token);
  const accept = useAcceptInvitation();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const joinPath = ROUTES.join(token);

  if (preview.isPending || isAuthLoading) {
    return (
      <AuthLayout title="You're invited">
        <LoadingState label="Opening your invitation…" />
      </AuthLayout>
    );
  }

  if (preview.isError) {
    return (
      <AuthLayout title="You're invited">
        <ErrorState error={preview.error} onRetry={() => void preview.refetch()} />
      </AuthLayout>
    );
  }

  const invitation = preview.data;
  if (!invitation) {
    return (
      <AuthLayout title="Invitation not found">
        <Alert tone="error">
          This invitation link is not valid. Please check that you copied the whole link.
        </Alert>
      </AuthLayout>
    );
  }

  if (invitation.status !== 'pending') {
    return (
      <AuthLayout title={invitation.weddingName}>
        <Alert tone="info">{UNAVAILABLE_MESSAGES[invitation.status]}</Alert>
        {user && (
          <p className="mt-6 text-center">
            <Link to={ROUTES.app} className="text-sm font-medium underline-offset-2 hover:underline">
              Go to my journal
            </Link>
          </p>
        )}
      </AuthLayout>
    );
  }

  const acceptError = accept.isError ? toAppError(accept.error) : null;

  return (
    <AuthLayout
      title="You're invited"
      subtitle={`${invitation.inviterName} would like to plan ${invitation.weddingName} with you.`}
    >
      <p className="rounded-xl bg-cream/60 p-4 text-center text-sm text-ink-muted">
        This invitation is for <strong className="text-ink">{invitation.invitedEmailHint}</strong>
      </p>

      {user ? (
        <div className="mt-6 flex flex-col gap-4">
          {acceptError && <Alert tone="error">{getErrorMessage(acceptError)}</Alert>}
          <Button
            fullWidth
            isLoading={accept.isPending}
            onClick={() => {
              accept.mutate(token, { onSuccess: () => void navigate(ROUTES.app, { replace: true }) });
            }}
          >
            Accept and open our journal
          </Button>
          <p className="text-center text-xs text-ink-muted">
            Signed in as <span className="break-all">{user.email}</span>.{' '}
            <button
              type="button"
              className="underline underline-offset-2"
              onClick={() => {
                signOut.mutate(undefined, {
                  onSuccess: () => void navigate(withNext(ROUTES.login, joinPath)),
                });
              }}
            >
              Use a different account
            </button>
          </p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          <Link
            to={withNext(ROUTES.register, joinPath)}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 font-medium text-ivory hover:bg-ink/90"
          >
            Create my account
          </Link>
          <Link
            to={withNext(ROUTES.login, joinPath)}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-white px-5 font-medium text-ink hover:border-champagne"
          >
            I already have an account
          </Link>
          <p className="text-center text-xs text-ink-muted">
            Use the email address this invitation was sent to.
          </p>
        </div>
      )}
    </AuthLayout>
  );
}
