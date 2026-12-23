import { Plus } from 'lucide-react';
import { EventForm } from '@/components/wedding/EventForm';
import { TimelineEventCard } from '@/components/wedding/TimelineEventCard';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useCurrentWorkspace } from '@/hooks/useCurrentWorkspace';
import { useEditorState } from '@/hooks/useEditorState';
import { useEventMutations, useWeddingEvents } from '@/hooks/useWeddingEvents';
import { eventToForm } from '@/schemas/event';
import type { WeddingEventDetails } from '@/types/domain';
import { todayInTimeZone } from '@/utils/dates';

export function TimelinePage() {
  const { wedding } = useCurrentWorkspace();
  const events = useWeddingEvents(wedding.id);
  const mutations = useEventMutations(wedding.id);
  const editor = useEditorState<WeddingEventDetails>();
  const today = todayInTimeZone(wedding.timezone);
  const editingEvent = editor.editing === 'new' ? undefined : (editor.editing ?? undefined);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Wedding Timeline"
        description="Tunang, Nikah, Majlis and every other milestone. Choose which ones appear on your public invitation."
        actions={
          <Button onClick={editor.openCreate}>
            <Plus aria-hidden="true" className="size-4" />
            Add event
          </Button>
        }
      />

      {events.isPending && <LoadingState label="Loading your timeline…" />}
      {events.isError && <ErrorState error={events.error} onRetry={() => void events.refetch()} />}
      {events.isSuccess && events.data.length === 0 && (
        <EmptyState
          title="Your timeline is empty"
          description="Add your first milestone to start the countdown."
          action={<Button onClick={editor.openCreate}>Add event</Button>}
        />
      )}
      {events.isSuccess && events.data.length > 0 && (
        <ol className="relative flex flex-col gap-5 before:absolute before:top-2 before:bottom-2 before:left-[6px] before:w-px before:bg-line">
          {events.data.map((event) => (
            <TimelineEventCard
              key={event.id}
              event={event}
              today={today}
              onEdit={() => {
                editor.openEdit(event);
              }}
              onDelete={() => {
                editor.openDelete(event);
              }}
            />
          ))}
        </ol>
      )}

      <Dialog
        open={editor.editing !== null}
        size="lg"
        title={editingEvent ? `Edit ${editingEvent.name}` : 'Add an event'}
        onClose={editor.closeEditor}
      >
        <EventForm
          key={editingEvent?.id ?? 'new'}
          defaultValues={eventToForm(editingEvent)}
          submitLabel={editingEvent ? 'Save changes' : 'Add event'}
          onCancel={editor.closeEditor}
          onSubmit={async (input) => {
            if (editingEvent) await mutations.update.mutateAsync({ id: editingEvent.id, input });
            else await mutations.create.mutateAsync(input);
            editor.closeEditor();
          }}
        />
      </Dialog>

      <ConfirmDialog
        open={editor.deleting !== null}
        title="Delete this event?"
        message={`"${editor.deleting?.name ?? ''}" will be removed from your timeline and invitation. This cannot be undone.`}
        confirmLabel="Delete event"
        isPending={mutations.remove.isPending}
        error={mutations.remove.error}
        onClose={() => {
          mutations.remove.reset();
          editor.closeDelete();
        }}
        onConfirm={() => {
          if (editor.deleting) mutations.remove.mutate(editor.deleting.id, { onSuccess: editor.closeDelete });
        }}
      />
    </div>
  );
}
