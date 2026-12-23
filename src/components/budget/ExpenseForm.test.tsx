import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ExpenseForm } from '@/components/budget/ExpenseForm';
import { expenseToForm } from '@/schemas/budget';
import { makeCategory } from '@/test/fixtures';

const categories = [makeCategory({ id: 'c1', name: 'Venue' }), makeCategory({ id: 'c2', name: 'Attire' })];

const renderForm = () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <ExpenseForm
      categories={categories}
      defaultValues={expenseToForm(undefined, 'c1')}
      submitLabel="Add expense"
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  return onSubmit;
};

describe('ExpenseForm', () => {
  it('validates the amount and the paid amount', async () => {
    const onSubmit = renderForm();
    await userEvent.type(screen.getByLabelText('Description'), 'Venue deposit');
    await userEvent.type(screen.getByLabelText(/Total amount/), '1000');
    await userEvent.clear(screen.getByLabelText(/Amount paid/));
    await userEvent.type(screen.getByLabelText(/Amount paid/), '1200');
    await userEvent.click(screen.getByRole('button', { name: 'Add expense' }));
    expect(await screen.findByText('Amount paid cannot be more than the total.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a valid expense', async () => {
    const onSubmit = renderForm();
    await userEvent.type(screen.getByLabelText('Description'), 'Baju nikah');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'c2');
    await userEvent.type(screen.getByLabelText(/Total amount/), '1,800.50');
    await userEvent.selectOptions(screen.getByLabelText('Paid by'), 'bride');
    await userEvent.click(screen.getByRole('button', { name: 'Add expense' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Baju nikah',
        categoryId: 'c2',
        amount: 1800.5,
        amountPaid: 0,
        paidBy: 'bride',
      }),
    );
  });
});
