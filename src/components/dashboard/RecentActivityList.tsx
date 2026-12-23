import type { Activity, WeddingMember } from '@/types/domain';
import { formatTimeAgo } from '@/utils/dates';

interface RecentActivityListProps {
  activities: readonly Activity[];
  members: readonly WeddingMember[];
  currentUserId: string;
}

export function RecentActivityList({ activities, members, currentUserId }: RecentActivityListProps) {
  if (activities.length === 0) {
    return <p className="text-sm text-ink-muted">Changes you both make will show up here.</p>;
  }
  const nameOf = (actorId: string | null) => {
    if (actorId === currentUserId) return 'You';
    const member = members.find((candidate) => candidate.userId === actorId);
    return member?.displayName.split(' ')[0] || 'Someone';
  };
  return (
    <ul className="flex flex-col gap-3">
      {activities.map((activity) => (
        <li key={activity.id} className="flex gap-3 text-sm">
          <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-champagne" />
          <span className="min-w-0">
            <span className="block break-words">{activity.summary}</span>
            <span className="block text-xs text-ink-muted">
              {nameOf(activity.actorId)} ·{' '}
              <time dateTime={activity.createdAt}>{formatTimeAgo(activity.createdAt)}</time>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
