import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceContext } from '@/contexts/workspaceContext';
import { BudgetPage } from '@/pages/dashboard/BudgetPage';
import * as budgetService from '@/services/budgetService';
import * as savingsService from '@/services/savingsService';
import { makeCategory, makeExpense, makeSavings, TEST_WORKSPACE } from '@/test/fixtures';
import { renderWithProviders } from '@/test/renderWithProviders';

vi.mock('@/services/budgetService');
vi.mock('@/services/savingsService');

describe('BudgetPage', () => {
  beforeEach(() => {
    const venue = makeCategory({ id: 'venue', name: 'Venue', estimatedAmount: 10000 });
    vi.mocked(budgetService.listBudgetCategories).mockResolvedValue([venue]);
    vi.mocked(budgetService.listExpenses).mockResolvedValue([
      makeExpense({
        categoryId: 'venue',
        description: 'Hall deposit',
        amount: 4000,
        amountPaid: 1000,
        paidBy: 'groom',
        paymentStatus: 'partially_paid',
      }),
    ]);
    vi.mocked(savingsService.listSavings).mockResolvedValue([
      makeSavings({ role: 'bride', memberName: 'Test Bride', currentAmount: 2500, targetAmount: 10000 }),
    ]);
    vi.mocked(savingsService.listSavingsTransactions).mockResolvedValue([]);
  });

  it('summarises the budget, savings, categories and expenses', async () => {
    renderWithProviders(
      <WorkspaceContext value={TEST_WORKSPACE}>
        <BudgetPage />
      </WorkspaceContext>,
    );

    const overview = (await screen.findByRole('heading', { name: 'Budget overview' })).closest('section');
    expect(overview).not.toBeNull();
    const tiles = within(overview as HTMLElement);
    expect(tiles.getByText('Total budget').nextSibling).toHaveTextContent('10,000.00');
    expect(tiles.getByText('Remaining').nextSibling).toHaveTextContent('6,000.00');
    expect(tiles.getByText('Paid so far').nextSibling).toHaveTextContent('1,000.00');

    expect(screen.getByText("Bride's savings")).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: /Venue/ })).toBeInTheDocument();
    expect(screen.getByText('Hall deposit')).toBeInTheDocument();
  });
});
