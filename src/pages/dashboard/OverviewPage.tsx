import { Link } from 'react-router';
import { UserPlus } from 'lucide-react';
import { CountdownCard } from '@/components/dashboard/CountdownCard';
import { FinanceSummaryCard } from '@/components/dashboard/FinanceSummaryCard';
import { RecentActivityList } from '@/components/dashboard/RecentActivityList';
import { UpcomingList } from '@/components/dashboard/UpcomingList';
import { Card, CardTitle } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatTile } from '@/components/ui/StatTile';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { ROUTES } from '@/constants/app';
import { useBudgetCategories, useExpenses } from '@/hooks/useBudget';
import { useCurrentWorkspace } from '@/hooks/useCurrentWorkspace';
import { useRecentActivities, useTaskSummaries } from '@/hooks/useDashboard';
import { useGuests } from '@/hooks/useGuests';
import { useSavings } from '@/hooks/useSavings';
import { useWeddingEvents } from '@/hooks/useWeddingEvents';
import { summarizeBudget } from '@/utils/budget';
import { todayInTimeZone } from '@/utils/dates';
import { guestStats } from '@/utils/guests';
import { summarizeSavings } from '@/utils/savings';
import { taskStats } from '@/utils/tasks';
import { buildUpcoming } from '@/utils/upcoming';

export function OverviewPage() {
  const { wedding, members, currentMember, partner } = useCurrentWorkspace();
  const events = useWeddingEvents(wedding.id);
  const categories = useBudgetCategories(wedding.id);
  const expenses = useExpenses(wedding.id);
  const savings = useSavings(wedding.id, members);
  const tasks = useTaskSummaries(wedding.id);
  const guests = useGuests(wedding.id);
  const activities = useRecentActivities(wedding.id);
  const today = todayInTimeZone(wedding.timezone);
  const firstName = currentMember.displayName.split(' ')[0] ?? '';

  const summaryQueries = [categories, expenses, savings, tasks, guests];
  const summaryError = summaryQueries.find((query) => query.isError)?.error;
  const summaryReady = categories.data && expenses.data && savings.data && tasks.data && guests.data;

  return (
    <div className="flex flex-col gap-10">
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
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="countdown-heading" className="text-3xl">
            Counting down
          </h2>
          <Link to={ROUTES.timeline} className="text-sm underline-offset-4 hover:underline">
            Edit timeline
          </Link>
        </div>
        {events.isPending && <LoadingState label="Loading your milestones…" />}
        {events.isError && <ErrorState error={events.error} onRetry={() => void events.refetch()} />}
        {events.isSuccess && events.data.length === 0 && (
          <EmptyState
            title="No milestones yet"
            description="Add Tunang, Nikah and Majlis on your timeline."
          />
        )}
        {events.isSuccess && events.data.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {events.data.map((event) => (
              <CountdownCard key={event.id} event={event} today={today} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="summary-heading" className="flex flex-col gap-4">
        <h2 id="summary-heading" className="text-3xl">
          At a glance
        </h2>
        {summaryError !== undefined && (
          <ErrorState
            error={summaryError}
            onRetry={() => {
              for (const query of summaryQueries) void query.refetch();
            }}
          />
        )}
        {summaryError === undefined && !summaryReady && <LoadingState label="Gathering your plans…" />}
        {summaryReady && (
          <SummaryGrid
            today={today}
            budget={summarizeBudget(categories.data, expenses.data, wedding.budgetTarget)}
            savings={summarizeSavings(savings.data)}
            tasks={taskStats(tasks.data, today)}
            guests={guestStats(guests.data)}
            upcoming={buildUpcoming(
              { events: events.data ?? [], tasks: tasks.data, expenses: expenses.data },
              today,
            )}
          />
        )}
      </section>

      <section aria-labelledby="activity-heading">
        <Card>
          <h2 id="activity-heading" className="font-serif text-2xl">
            Recent activity
          </h2>
          <div className="mt-4">
            {activities.isPending && <LoadingState label="Loading activity…" />}
            {activities.isError && (
              <ErrorState error={activities.error} onRetry={() => void activities.refetch()} />
            )}
            {activities.isSuccess && (
              <RecentActivityList
                activities={activities.data}
                members={members}
                currentUserId={currentMember.userId}
              />
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}

interface SummaryGridProps {
  today: string;
  budget: ReturnType<typeof summarizeBudget>;
  savings: ReturnType<typeof summarizeSavings>;
  tasks: ReturnType<typeof taskStats>;
  guests: ReturnType<typeof guestStats>;
  upcoming: ReturnType<typeof buildUpcoming>;
}

function SummaryGrid({ budget, savings, tasks, guests, upcoming }: SummaryGridProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <FinanceSummaryCard budget={budget} savings={savings} />
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          <CardTitle>Preparation</CardTitle>
          <div className="grid grid-cols-3 gap-3">
            <StatTile label="Done" value={tasks.completed} />
            <StatTile label="To do" value={tasks.pending} />
            <StatTile label="Overdue" value={tasks.overdue} />
          </div>
          <ProgressBar value={tasks.completionPercent} label="Checklist completion" tone="sage" />
          <p className="-mt-2 text-xs text-ink-muted">
            {tasks.completionPercent}% of {tasks.total} tasks complete
          </p>
        </Card>
        <Card className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3">
            <CardTitle>Guests</CardTitle>
            <Link to={ROUTES.guests} className="text-sm underline-offset-4 hover:underline">
              Open guest list
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Invited" value={guests.totalPeople} />
            <StatTile label="Bride's side" value={guests.brideGuests} />
            <StatTile label="Groom's side" value={guests.groomGuests} />
            <StatTile label="Attending" value={guests.expectedAttendance} />
          </div>
        </Card>
      </div>
      <Card className="lg:col-span-2">
        <CardTitle>Coming up</CardTitle>
        <div className="mt-3">
          <UpcomingList items={upcoming} />
        </div>
      </Card>
    </div>
  );
}
