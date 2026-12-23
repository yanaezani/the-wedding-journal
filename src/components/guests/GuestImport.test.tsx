import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GuestImport } from '@/components/guests/GuestImport';

const csvFile = (content: string) => new File([content], 'guests.csv', { type: 'text/csv' });

describe('GuestImport', () => {
  it('previews valid rows, lists skipped lines and imports on confirm', async () => {
    const onImport = vi.fn().mockResolvedValue(undefined);
    render(<GuestImport onImport={onImport} onCancel={vi.fn()} />);

    await userEvent.upload(
      screen.getByLabelText('CSV file'),
      csvFile('Full name,Email\nGuest One,\nGuest Two,not-an-email\n'),
    );

    expect(await screen.findByText('Guest One')).toBeInTheDocument();
    expect(screen.getByText(/Line 3:/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Import 1 guests' }));
    expect(onImport).toHaveBeenCalledWith([expect.objectContaining({ fullName: 'Guest One' })]);
  });

  it('keeps the import button disabled until a file has valid rows', async () => {
    render(<GuestImport onImport={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Import/ })).toBeDisabled();
    await userEvent.upload(screen.getByLabelText('CSV file'), csvFile('Phone\n0123\n'));
    expect(await screen.findByText(/Full name" column is required/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Import/ })).toBeDisabled();
  });

  it('shows an error if saving fails', async () => {
    const onImport = vi.fn().mockRejectedValue(new Error('Network down'));
    render(<GuestImport onImport={onImport} onCancel={vi.fn()} />);
    await userEvent.upload(screen.getByLabelText('CSV file'), csvFile('Name\nGuest One\n'));
    await userEvent.click(await screen.findByRole('button', { name: 'Import 1 guests' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
