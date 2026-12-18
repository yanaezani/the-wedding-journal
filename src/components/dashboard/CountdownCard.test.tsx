import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CountdownCard } from '@/components/dashboard/CountdownCard';
import type { WeddingEvent } from '@/types/domain';

const baseEvent: WeddingEvent = {
  id: '1',
  name: 'Nikah',
  category: 'nikah',
  eventDate: '2027-06-12',
  startTime: '10:00:00',
  endTime: null,
  venue: 'Masjid (test venue)',
  address: '',
  mapsUrl: 'https://maps.google.com/?q=test',
  status: 'planning',
  isPublic: false,
  sortOrder: 2,
};

describe('CountdownCard', () => {
  it('shows days remaining, date, time and a maps link', () => {
    render(<CountdownCard event={baseEvent} today="2027-06-02" />);

    expect(screen.getByRole('heading', { name: 'Nikah' })).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('days to go')).toBeInTheDocument();
    expect(screen.getByText('Saturday, 12 June 2027 · 10:00 AM')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Masjid (test venue)' })).toHaveAttribute(
      'href',
      baseEvent.mapsUrl,
    );
  });

  it('handles events without a date or location', () => {
    render(
      <CountdownCard
        event={{ ...baseEvent, eventDate: null, startTime: null, venue: '', mapsUrl: null }}
        today="2027-06-02"
      />,
    );

    expect(screen.getByText('Date not set')).toBeInTheDocument();
    expect(screen.getByText('Date to be confirmed')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows "Today" on the day itself', () => {
    render(<CountdownCard event={baseEvent} today="2027-06-12" />);
    expect(screen.getByText('Today')).toBeInTheDocument();
  });
});
