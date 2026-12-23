import { Link } from 'react-router';
import { CalendarHeart, CheckSquare, Wallet } from 'lucide-react';
import { AVAILABLE_NAVIGATION } from '@/constants/navigation';
import { formatEventDate } from '@/utils/dates';
import type { UpcomingItem, UpcomingKind } from '@/utils/upcoming';

const ICONS: Record<UpcomingKind, typeof Wallet> = {
  event: CalendarHeart,
  task: CheckSquare,
  payment: Wallet,
};
const KIND_LABELS: Record<UpcomingKind, string> = { event: 'Event', task: 'Task', payment: 'Payment due' };
const AVAILABLE_PATHS = new Set(AVAILABLE_NAVIGATION.map((item) => item.path));

export function UpcomingList({ items }: { items: readonly UpcomingItem[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-ink-muted">Nothing due in the next 60 days.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => {
        const Icon = ICONS[item.kind];
        const body = (
          <>
            <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{item.title}</span>
              <span className="block text-xs text-ink-muted">
                {KIND_LABELS[item.kind]} ·{' '}
                <span className={item.overdue ? 'font-medium text-danger' : ''}>
                  {item.overdue ? 'Overdue, was due ' : ''}
                  {formatEventDate(item.date)}
                </span>
              </span>
            </span>
          </>
        );
        return (
          <li key={item.id}>
            {AVAILABLE_PATHS.has(item.path) ? (
              <Link
                to={item.path}
                className="-mx-2 flex gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-cream/60"
              >
                {body}
              </Link>
            ) : (
              <div className="flex gap-3 py-2.5 text-sm">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
