import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { InviteLinkResult } from '@/components/settings/InviteLinkResult';

const invitation = {
  invitationId: 'id',
  expiresAt: '2099-01-01T00:00:00Z',
  inviteUrl: 'http://localhost:5173/join/token-value',
  emailSent: false,
};

describe('InviteLinkResult', () => {
  it('shows the link with copy and WhatsApp share options', async () => {
    const user = userEvent.setup();
    render(<InviteLinkResult invitation={invitation} />);

    expect(screen.getByText('Invitation ready to share')).toBeInTheDocument();
    expect(screen.getByLabelText('Invitation link')).toHaveValue(invitation.inviteUrl);
    expect(screen.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute(
      'href',
      expect.stringContaining(encodeURIComponent(invitation.inviteUrl)),
    );

    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe(invitation.inviteUrl);
  });

  it('confirms when the email was sent', () => {
    render(<InviteLinkResult invitation={{ ...invitation, emailSent: true }} />);
    expect(screen.getByText('Invitation emailed')).toBeInTheDocument();
  });
});
