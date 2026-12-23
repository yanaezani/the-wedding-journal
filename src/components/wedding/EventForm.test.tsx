import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventForm } from '@/components/wedding/EventForm';
import { eventToForm } from '@/schemas/event';

const renderForm = (onSubmit = vi.fn().mockResolvedValue(undefined)) => {
  render(
    <EventForm
      defaultValues={eventToForm()}
      submitLabel="Add event"
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  return onSubmit;
};

describe('EventForm', () => {
  it('requires a name', async () => {
    const onSubmit = renderForm();
    await userEvent.click(screen.getByRole('button', { name: 'Add event' }));
    expect(await screen.findByText('Please name the event.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects an end time before the start time', async () => {
    const onSubmit = renderForm();
    await userEvent.type(screen.getByLabelText('Event name'), 'Majlis');
    await userEvent.type(screen.getByLabelText(/Start time/), '14:00');
    await userEvent.type(screen.getByLabelText(/End time/), '11:00');
    await userEvent.click(screen.getByRole('button', { name: 'Add event' }));
    expect(await screen.findByText('End time must be after the start time.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits parsed values, private by default', async () => {
    const onSubmit = renderForm();
    await userEvent.type(screen.getByLabelText('Event name'), 'Majlis');
    await userEvent.type(screen.getByLabelText(/Estimated budget/), '2,500');
    await userEvent.click(screen.getByRole('button', { name: 'Add event' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Majlis', estimatedBudget: 2500, eventDate: null, isPublic: false }),
    );
  });
});
