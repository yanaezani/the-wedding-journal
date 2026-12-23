import type { Expense, TaskSummaryItem, WeddingEvent } from '@/types/domain';
import { daysBetween } from '@/utils/dates';

export type UpcomingKind = 'event' | 'task' | 'payment';

export interface UpcomingItem {
  id: string;
  kind: UpcomingKind;
  title: string;
  date: string;
  overdue: boolean;
  path: string;
}

export const UPCOMING_WINDOW_DAYS = 60;

interface UpcomingSources {
  events: readonly WeddingEvent[];
  tasks: readonly TaskSummaryItem[];
  expenses: readonly Expense[];
}

const withinWindow = (today: string, date: string) => {
  const days = daysBetween(today, date);
  return days !== null && days <= UPCOMING_WINDOW_DAYS;
};

/**
 * Upcoming dates for the next 60 days, plus anything overdue that still needs action
 * (unfinished tasks, unpaid expenses). Past events are not shown.
 */
export function buildUpcoming(sources: UpcomingSources, today: string, limit = 8): UpcomingItem[] {
  const items: UpcomingItem[] = [];

  for (const event of sources.events) {
    if (
      event.eventDate &&
      event.eventDate >= today &&
      withinWindow(today, event.eventDate) &&
      event.status !== 'cancelled'
    ) {
      items.push({
        id: `event-${event.id}`,
        kind: 'event',
        title: event.name,
        date: event.eventDate,
        overdue: false,
        path: '/app/timeline',
      });
    }
  }
  for (const task of sources.tasks) {
    if (task.status !== 'completed' && task.dueDate && withinWindow(today, task.dueDate)) {
      items.push({
        id: `task-${task.id}`,
        kind: 'task',
        title: task.title,
        date: task.dueDate,
        overdue: task.dueDate < today,
        path: '/app/checklist',
      });
    }
  }
  for (const expense of sources.expenses) {
    if (expense.paymentStatus !== 'paid' && expense.dueDate && withinWindow(today, expense.dueDate)) {
      items.push({
        id: `payment-${expense.id}`,
        kind: 'payment',
        title: expense.description,
        date: expense.dueDate,
        overdue: expense.dueDate < today,
        path: '/app/budget',
      });
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title)).slice(0, limit);
}
