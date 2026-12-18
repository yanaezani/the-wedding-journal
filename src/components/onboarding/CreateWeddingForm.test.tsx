import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CreateWeddingForm } from '@/components/onboarding/CreateWeddingForm';
import { AppError } from '@/lib/errors';

describe('CreateWeddingForm', () => {
  it('requires a journal name', async () => {
    const onSubmit = vi.fn();
    render(<CreateWeddingForm defaultDisplayName="Test" onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Begin our journal' }));

    expect(await screen.findByText('Please name your wedding journal.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the chosen role and only the dates provided', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<CreateWeddingForm defaultDisplayName="Test" onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Name of your journal'), 'Our Wedding');
    await userEvent.click(screen.getByRole('radio', { name: "I'm the groom" }));
    await userEvent.type(screen.getByLabelText(/Nikah/), '2027-06-12');
    await userEvent.click(screen.getByRole('button', { name: 'Begin our journal' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        weddingName: 'Our Wedding',
        myRole: 'groom',
        myDisplayName: 'Test',
        nikahDate: '2027-06-12',
        tunangDate: '',
        majlisDate: '',
      }),
    );
  });

  it('shows server errors', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new AppError('already_in_wedding'));
    render(<CreateWeddingForm defaultDisplayName="Test" onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Name of your journal'), 'Our Wedding');
    await userEvent.click(screen.getByRole('button', { name: 'Begin our journal' }));

    expect(await screen.findByText('This account already belongs to a wedding journal.')).toBeInTheDocument();
  });
});
