import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceContext } from '@/contexts/workspaceContext';
import { GuestsPage } from '@/pages/dashboard/GuestsPage';
import * as guestService from '@/services/guestService';
import { makeGuest, TEST_WORKSPACE } from '@/test/fixtures';
import { renderWithProviders } from '@/test/renderWithProviders';

vi.mock('@/services/guestService');

const renderPage = () =>
  renderWithProviders(
    <WorkspaceContext value={TEST_WORKSPACE}>
      <GuestsPage />
    </WorkspaceContext>,
  );

describe('GuestsPage', () => {
  beforeEach(() => {
    vi.mocked(guestService.listGuests).mockResolvedValue([
      makeGuest({ fullName: 'Guest Alpha', side: 'bride', companions: 1, rsvpStatus: 'attending' }),
      makeGuest({ fullName: 'Guest Beta', side: 'groom' }),
    ]);
    vi.mocked(guestService.createGuest).mockResolvedValue(undefined);
  });

  it('shows totals and filters the list', async () => {
    renderPage();
    const summary = await screen.findByRole('region', { name: 'Guest summary' });
    expect(within(summary).getByText('Total invited').nextSibling).toHaveTextContent('3');
    expect(within(summary).getByText('Expected attendance').nextSibling).toHaveTextContent('2');

    await userEvent.selectOptions(screen.getByLabelText('Filter by side'), 'groom');
    expect(screen.getByText('Showing 1 of 2 guests')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).queryByText('Guest Alpha')).not.toBeInTheDocument();
  });

  it('adds a guest through the dialog', async () => {
    renderPage();
    await screen.findByText('Showing 2 of 2 guests');
    await userEvent.click(screen.getByRole('button', { name: 'Add guest' }));
    const dialog = screen.getByRole('dialog', { name: 'Add a guest' });
    await userEvent.type(within(dialog).getByLabelText('Full name'), 'Guest Gamma');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add guest' }));
    expect(guestService.createGuest).toHaveBeenCalledWith(
      'wedding-test',
      expect.objectContaining({ fullName: 'Guest Gamma', side: 'bride', companions: 0 }),
    );
  });

  it('shows the empty state for a new wedding', async () => {
    vi.mocked(guestService.listGuests).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('No guests yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  });
});
