import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardDescription, CardTitle } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { Alert } from '@/components/ui/Alert';
import { InviteLinkResult } from '@/components/settings/InviteLinkResult';
import { PartnerInviteForm } from '@/components/settings/PartnerInviteForm';
import {
  usePartnerInvitations,
  useRevokePartnerInvitation,
  useSendPartnerInvitation,
} from '@/hooks/usePartnerInvitations';
import { getErrorMessage } from '@/lib/errors';
import type { SentInvitation, Workspace } from '@/types/domain';
import { formatRelativeExpiry } from '@/utils/dates';

export function PartnerInvitationPanel({ workspace }: { workspace: Workspace }) {
  const weddingId = workspace.wedding.id;
  const invitations = usePartnerInvitations(weddingId);
  const sendInvitation = useSendPartnerInvitation(weddingId);
  const revokeInvitation = useRevokePartnerInvitation(weddingId);
  const [lastSent, setLastSent] = useState<SentInvitation | null>(null);

  const partnerLabel = workspace.currentMember.role === 'bride' ? 'groom' : 'bride';

  if (workspace.partner) {
    return (
      <Card>
        <CardTitle>Your partner</CardTitle>
        <p className="mt-4 flex items-center gap-2 text-ink">
          <Heart aria-hidden="true" className="size-4 text-rose" fill="currentColor" />
          {workspace.partner.displayName || 'Your partner'} has joined and shares this journal with you.
        </p>
      </Card>
    );
  }

  const pending = invitations.data?.find((invitation) => invitation.status === 'pending') ?? null;

  return (
    <Card>
      <CardTitle>Invite your {partnerLabel}</CardTitle>
      <CardDescription>
        They will get their own login and see everything in this journal. Invitations expire after 7 days and
        only work for the email address you enter.
      </CardDescription>

      <div className="mt-5 flex flex-col gap-5">
        {invitations.isPending && <LoadingState label="Checking invitations…" />}
        {invitations.isError && (
          <ErrorState error={invitations.error} onRetry={() => void invitations.refetch()} />
        )}

        {pending && (
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-cream/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium break-all text-ink">{pending.email}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <Badge tone="champagne">Waiting</Badge>
                {formatRelativeExpiry(pending.expiresAt)}
                {pending.emailSentAt && <span>· Email sent</span>}
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              isLoading={revokeInvitation.isPending}
              onClick={() => {
                revokeInvitation.mutate(pending.id, {
                  onSuccess: () => {
                    setLastSent(null);
                  },
                });
              }}
            >
              Cancel invitation
            </Button>
          </div>
        )}
        {revokeInvitation.isError && <Alert tone="error">{getErrorMessage(revokeInvitation.error)}</Alert>}

        {lastSent && <InviteLinkResult invitation={lastSent} />}

        {invitations.isSuccess && (
          <div className="flex flex-col gap-2">
            {pending && (
              <p className="text-xs text-ink-muted">Sending a new link cancels the one that is waiting.</p>
            )}
            <PartnerInviteForm
              submitLabel={pending ? 'Send a new link' : 'Send invitation'}
              onSubmit={async ({ email }) => {
                const sent = await sendInvitation.mutateAsync({ email, replaceExisting: pending !== null });
                setLastSent(sent);
              }}
            />
          </div>
        )}
      </div>
    </Card>
  );
}
