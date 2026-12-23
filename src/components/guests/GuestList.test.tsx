import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GuestList } from '@/components/guests/GuestList';
import { makeGuest } from '@/test/fixtures';

describe('GuestList', () => {
  it('links to WhatsApp only for usable numbers, opening safely in a new tab', () => {
    render(
      <GuestList
        guests={[
          makeGuest({ fullName: 'With Phone', phone: '012-345 6789' }),
          makeGuest({ fullName: 'No Phone' }),
        ]}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    const links = screen.getAllByRole('link', { name: /WhatsApp With Phone/ });
    expect(links[0]).toHaveAttribute('href', 'https://wa.me/60123456789');
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByRole('link', { name: /WhatsApp No Phone/ })).not.toBeInTheDocument();
  });

  it('calls edit and delete with the guest', async () => {
    const guest = makeGuest({ fullName: 'Guest A' });
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<GuestList guests={[guest]} onEdit={onEdit} onDelete={onDelete} />);
    const table = screen.getByRole('table');
    await userEvent.click(within(table).getByRole('button', { name: 'Edit Guest A' }));
    await userEvent.click(within(table).getByRole('button', { name: 'Delete Guest A' }));
    expect(onEdit).toHaveBeenCalledWith(guest);
    expect(onDelete).toHaveBeenCalledWith(guest);
  });
});
