import { describe, expect, it } from 'vitest';
import { makeExpense, makeTask } from '@/test/fixtures';
import type { WeddingEvent } from '@/types/domain';
import { buildUpcoming } from '@/utils/upcoming';

const today = '2026-06-15';
const event = (overrides: Partial<WeddingEvent>): WeddingEvent => ({
  id: 'event-1',
  name: 'Test event',
  category: 'nikah',
  eventDate: null,
  startTime: null,
  endTime: null,
  venue: '',
  address: '',
  mapsUrl: null,
  status: 'planning',
  isPublic: false,
  sortOrder: 0,
  ...overrides,
});

describe('buildUpcoming', () => {
  it('merges events, tasks and payments within 60 days, sorted by date', () => {
    const items = buildUpcoming(
      {
        events: [
          event({ id: 'e1', name: 'Soon', eventDate: '2026-07-01' }),
          event({ id: 'e2', name: 'Far', eventDate: '2026-12-01' }),
        ],
        tasks: [
          makeTask({ id: 't1', title: 'Late task', dueDate: '2026-06-01' }),
          makeTask({ id: 't2', title: 'Done', dueDate: '2026-06-20', status: 'completed' }),
        ],
        expenses: [
          makeExpense({ id: 'x1', description: 'Deposit', dueDate: '2026-06-20' }),
          makeExpense({ id: 'x2', description: 'Paid', dueDate: '2026-06-20', paymentStatus: 'paid' }),
        ],
      },
      today,
    );
    expect(items.map((item) => [item.title, item.kind, item.overdue])).toEqual([
      ['Late task', 'task', true],
      ['Deposit', 'payment', false],
      ['Soon', 'event', false],
    ]);
  });

  it('skips past and cancelled events', () => {
    const items = buildUpcoming(
      {
        events: [
          event({ eventDate: '2026-06-01' }),
          event({ id: 'e3', eventDate: '2026-06-20', status: 'cancelled' }),
        ],
        tasks: [],
        expenses: [],
      },
      today,
    );
    expect(items).toEqual([]);
  });

  it('respects the limit', () => {
    const tasks = Array.from({ length: 12 }, (_, index) =>
      makeTask({ dueDate: '2026-06-20', title: `Task ${String(index)}` }),
    );
    expect(buildUpcoming({ events: [], tasks, expenses: [] }, today, 5)).toHaveLength(5);
  });
});
