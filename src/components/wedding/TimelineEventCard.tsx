import { Clock, Eye, EyeOff, MapPin, Pencil, Trash2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EVENT_STATUS_LABELS } from '@/constants/labels';
import type { WeddingEventDetails } from '@/types/domain';
import { describeCountdown, formatEventDate, formatTime, getCountdown } from '@/utils/dates';
import { formatCurrency } from '@/utils/formatCurrency';

const STATUS_TONE = {
  planning: 'champagne',
  confirmed: 'sage',
  completed: 'neutral',
  cancelled: 'danger',
} as const;
const DOT_COLOR = {
  tunang: 'bg-rose',
  nikah: 'bg-champagne-deep',
  majlis: 'bg-sage',
  other: 'bg-ink-muted',
} as const;

interface TimelineEventCardProps {
  event: WeddingEventDetails;
  today: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function TimelineEventCard({ event, today, onEdit, onDelete }: TimelineEventCardProps) {
  const start = formatTime(event.startTime);
  const end = formatTime(event.endTime);
  const location = event.venue || event.address;

  return (
    <li className="relative pl-8">
      <span
        aria-hidden="true"
        className={`absolute top-6 left-0 size-3.5 rounded-full ring-4 ring-ivory ${DOT_COLOR[event.category]}`}
      />
      <article className="rounded-(--radius-card) border border-line bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-2xl">{event.name}</h3>
            <p className="mt-1 text-sm text-ink-muted">
              {formatEventDate(event.eventDate)}
              {event.eventDate && ` · ${describeCountdown(getCountdown(event.eventDate, today))}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[event.status]}>{EVENT_STATUS_LABELS[event.status]}</Badge>
            <Badge tone={event.isPublic ? 'sage' : 'neutral'}>
              {event.isPublic ? (
                <Eye aria-hidden="true" className="mr-1 size-3" />
              ) : (
                <EyeOff aria-hidden="true" className="mr-1 size-3" />
              )}
              {event.isPublic ? 'On invitation' : 'Private'}
            </Badge>
          </div>
        </div>

        <dl className="mt-4 grid gap-2 text-sm text-ink-muted sm:grid-cols-2">
          {start && (
            <div className="flex items-center gap-2">
              <dt className="sr-only">Time</dt>
              <Clock aria-hidden="true" className="size-4" />
              <dd>{end ? `${start} – ${end}` : start}</dd>
            </div>
          )}
          {location && (
            <div className="flex items-start gap-2">
              <dt className="sr-only">Location</dt>
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <dd>
                {event.mapsUrl ? (
                  <a
                    href={event.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-2 hover:underline"
                  >
                    {location}
                  </a>
                ) : (
                  location
                )}
              </dd>
            </div>
          )}
          {event.expectedGuests !== null && (
            <div className="flex items-center gap-2">
              <dt className="sr-only">Expected guests</dt>
              <Users aria-hidden="true" className="size-4" />
              <dd>{event.expectedGuests} guests expected</dd>
            </div>
          )}
          {event.estimatedBudget !== null && (
            <div className="flex items-center gap-2">
              <dt>Budget</dt>
              <dd className="text-ink tabular-nums">{formatCurrency(event.estimatedBudget)}</dd>
            </div>
          )}
        </dl>

        {event.description && <p className="mt-3 text-sm whitespace-pre-line">{event.description}</p>}
        {event.privateNotes && (
          <p className="mt-3 rounded-xl bg-cream/60 p-3 text-sm whitespace-pre-line">
            <span className="font-medium">Private notes: </span>
            {event.privateNotes}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <Button variant="secondary" size="sm" onClick={onEdit}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit<span className="sr-only"> {event.name}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={onDelete}>
            <Trash2 aria-hidden="true" className="size-4" />
            Delete<span className="sr-only"> {event.name}</span>
          </Button>
        </div>
      </article>
    </li>
  );
}
