import { useState } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { SentInvitation } from '@/types/domain';

const COPY_FEEDBACK_MS = 2000;

export function InviteLinkResult({ invitation }: { invitation: SentInvitation }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Join me on The Wedding Journal so we can plan together: ${invitation.inviteUrl}`,
  )}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invitation.inviteUrl);
      setCopyState('copied');
      setTimeout(() => {
        setCopyState('idle');
      }, COPY_FEEDBACK_MS);
    } catch {
      setCopyState('failed');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Alert tone="success" title={invitation.emailSent ? 'Invitation emailed' : 'Invitation ready to share'}>
        {invitation.emailSent
          ? 'Your partner will receive an email shortly. You can also share the link below.'
          : 'Share this private link with your partner. It is shown only once and expires in 7 days.'}
      </Alert>
      <label htmlFor="invite-link" className="sr-only">
        Invitation link
      </label>
      <Input
        id="invite-link"
        readOnly
        value={invitation.inviteUrl}
        onFocus={(event) => {
          event.target.select();
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => void copy()}>
          {copyState === 'copied' ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <Copy aria-hidden="true" className="size-4" />
          )}
          {copyState === 'copied' ? 'Copied' : 'Copy link'}
        </Button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink hover:border-champagne"
        >
          <MessageCircle aria-hidden="true" className="size-4" />
          Share on WhatsApp
        </a>
      </div>
      {copyState === 'failed' && (
        <p className="text-sm text-danger">Copy failed. Select the link and copy it manually.</p>
      )}
    </div>
  );
}
