import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PartnerInviteForm } from '@/components/settings/PartnerInviteForm';
import { AppError } from '@/lib/errors';

describe('PartnerInviteForm', () => {
  it('validates the email before submitting', async () => {
    const onSubmit = vi.fn();
    render(<PartnerInviteForm submitLabel="Send invitation" onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText("Partner's email"), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }));

    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits and clears the field on success', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<PartnerInviteForm submitLabel="Send invitation" onSubmit={onSubmit} />);

    const input = screen.getByLabelText("Partner's email");
    await userEvent.type(input, 'groom@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }));

    expect(onSubmit).toHaveBeenCalledWith({ email: 'groom@example.com' });
    expect(input).toHaveValue('');
  });

  it('shows backend errors such as a duplicate invitation', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new AppError('invitation_already_pending'));
    render(<PartnerInviteForm submitLabel="Send invitation" onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText("Partner's email"), 'groom@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }));

    expect(await screen.findByText(/An invitation is already waiting/)).toBeInTheDocument();
  });
});
