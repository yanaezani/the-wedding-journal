import { MapPin } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import type { WeddingEvent } from '@/types/domain';
import { describeCountdown, formatEventDate, formatTime, getCountdown } from '@/utils/dates';

const ACCENT_BY_CATEGORY: Record<WeddingEvent['category'], string> = {
  tunang: 'bg-rose',
  nikah: 'bg-champagne',
  majlis: 'bg-sage',
  other: 'bg-cream',
};

export function CountdownCard({ event, today }: { event: WeddingEvent; today: string }) {
  const countdown = getCountdown(event.eventDate, today);
  const startTime = formatTime(event.startTime);
  const location = event.venue || event.address;

  return (
    <Card className="relative overflow-hidden">
      <span
        aria-hidden="true"
        className={cn('absolute inset-x-0 top-0 h-1', ACCENT_BY_CATEGORY[event.category])}
      />
      <h3 className="text-2xl">{event.name}</h3>
      <p className="mt-1 text-sm text-ink-muted">
        {formatEventDate(event.eventDate)}
        {startTime && ` · ${startTime}`}
      </p>
      <p className="mt-5 font-serif text-4xl text-ink lining-nums" aria-live="polite">
        {countdown.kind === 'upcoming' ? (
          <>
            {countdown.days}
            <span className="ml-2 font-sans text-sm text-ink-muted">
              {countdown.days === 1 ? 'day to go' : 'days to go'}
            </span>
          </>
        ) : (
          <span className="text-2xl">{describeCountdown(countdown)}</span>
        )}
      </p>
      {location && (
        <p className="mt-4 flex items-start gap-1.5 text-sm text-ink-muted">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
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
        </p>
      )}
    </Card>
  );
}
