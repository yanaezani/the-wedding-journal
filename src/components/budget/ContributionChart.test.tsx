import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ContributionChart } from '@/components/budget/ContributionChart';

describe('ContributionChart', () => {
  it('labels every payer with amount and share, not colour alone', () => {
    render(<ContributionChart totals={{ bride: 300, groom: 100, shared: 0 }} />);
    expect(screen.getByText('Bride').closest('li')).toHaveTextContent(/RM\s?300\.00\s*\(75%\)/);
    expect(screen.getByText('Groom').closest('li')).toHaveTextContent('(25%)');
    expect(screen.getByText('Shared').closest('li')).toHaveTextContent('(0%)');
  });

  it('shows an empty message when nothing is paid', () => {
    render(<ContributionChart totals={{ bride: 0, groom: 0, shared: 0 }} />);
    expect(screen.getByText('No payments recorded yet.')).toBeInTheDocument();
  });
});
