import { Link } from 'react-router';
import { UserPlus } from 'lucide-react';
import { CountdownCard } from '@/components/dashboard/CountdownCard';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { ROUTES } from '@/constants/app';
import { useCurrentWorkspace } from '@/hooks/useCurrentWorkspace';
import { useWeddingEvents } from '@/hooks/useWeddingEvents';
import { todayInTimeZone } from '@/utils/dates';

export function OverviewPage() {
  const { wedding, currentMember, partner } = useCurrentWorkspace();
  const events = useWeddingEvents(wedding.id);
  const today = todayInTimeZone(wedding.timezone);
  const firstName = currentMember.displayName.split(' ')[0] ?? '';

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm tracking-[0.2em] text-ink-muted uppercase">Our journey</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">
          {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        </h1>
        <p className="mt-2 text-ink-muted">{wedding.name}</p>
      </header>

      {!partner && (
        <Card className="flex flex-col gap-4 border-champagne/70 bg-cream/50 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-serif text-2xl">Plan together</p>
            <p className="mt-1 text-sm text-ink-muted">
              Invite your {currentMember.role === 'bride' ? 'groom' : 'bride'} so you can share this journal.
            </p>
          </div>
          <Link
            to={ROUTES.settings}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-ivory hover:bg-ink/90"
          >
            <UserPlus aria-hidden="true" className="size-4" />
            Invite partner
          </Link>
        </Card>
      )}

      <section aria-labelledby="countdown-heading" className="flex flex-col gap-4">
        <h2 id="countdown-heading" className="text-3xl">
          Counting down
        </h2>
        {events.isPending && <LoadingState label="Loading your milestones…" />}
        {events.isError && <ErrorState error={events.error} onRetry={() => void events.refetch()} />}
        {events.isSuccess && events.data.length === 0 && (
          <EmptyState title="No milestones yet" description="Your wedding events will appear here." />
        )}
        {events.isSuccess && events.data.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {events.data.map((event) => (
              <CountdownCard key={event.id} event={event} today={today} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
