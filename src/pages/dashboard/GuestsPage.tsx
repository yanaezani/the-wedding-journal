import { useState } from 'react';
import { Download, Plus, Upload } from 'lucide-react';
import { GuestFiltersBar } from '@/components/guests/GuestFiltersBar';
import { GuestForm } from '@/components/guests/GuestForm';
import { GuestImport } from '@/components/guests/GuestImport';
import { GuestList } from '@/components/guests/GuestList';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatTile } from '@/components/ui/StatTile';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useCurrentWorkspace } from '@/hooks/useCurrentWorkspace';
import { useEditorState } from '@/hooks/useEditorState';
import { useGuestMutations, useGuests } from '@/hooks/useGuests';
import { EMPTY_GUEST_FORM, guestToForm } from '@/schemas/guest';
import type { Guest } from '@/types/domain';
import { downloadTextFile } from '@/utils/csv';
import { guestsToCsv } from '@/utils/guestCsv';
import { EMPTY_GUEST_FILTERS, filterGuests, guestStats } from '@/utils/guests';

export function GuestsPage() {
  const { wedding } = useCurrentWorkspace();
  const guests = useGuests(wedding.id);
  const mutations = useGuestMutations(wedding.id);
  const editor = useEditorState<Guest>();
  const [filters, setFilters] = useState(EMPTY_GUEST_FILTERS);
  const [isImporting, setIsImporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const editingGuest = editor.editing === 'new' ? undefined : (editor.editing ?? undefined);

  const exportCsv = () => {
    if (!guests.data) return;
    downloadTextFile(`guest-list-${new Date().toISOString().slice(0, 10)}.csv`, guestsToCsv(guests.data));
  };

  const stats = guestStats(guests.data ?? []);
  const visible = guests.data ? filterGuests(guests.data, filters) : [];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Guests"
        description="Everyone you are inviting, from both sides. Phone numbers and notes stay private to the two of you."
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!guests.data?.length}>
              <Download aria-hidden="true" className="size-4" />
              Export CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setIsImporting(true);
              }}
            >
              <Upload aria-hidden="true" className="size-4" />
              Import CSV
            </Button>
            <Button onClick={editor.openCreate}>
              <Plus aria-hidden="true" className="size-4" />
              Add guest
            </Button>
          </>
        }
      />

      {notice && (
        <Alert
          tone="success"
          onDismiss={() => {
            setNotice(null);
          }}
        >
          {notice}
        </Alert>
      )}

      {guests.isPending && <LoadingState label="Loading your guest list…" />}
      {guests.isError && <ErrorState error={guests.error} onRetry={() => void guests.refetch()} />}

      {guests.isSuccess && (
        <>
          <section aria-label="Guest summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label="Total invited"
              value={stats.totalPeople}
              hint={`${String(stats.totalGuests)} invitations`}
              emphasis
            />
            <StatTile label="Bride's side" value={stats.brideGuests} />
            <StatTile label="Groom's side" value={stats.groomGuests} />
            <StatTile
              label="Expected attendance"
              value={stats.expectedAttendance}
              hint={`${String(stats.attending)} attending · ${String(stats.pending)} pending · ${String(stats.declined)} declined`}
            />
          </section>

          {guests.data.length === 0 ? (
            <EmptyState
              title="No guests yet"
              description="Add guests one by one, or import a CSV file from a spreadsheet."
              action={<Button onClick={editor.openCreate}>Add your first guest</Button>}
            />
          ) : (
            <section aria-label="Guest list" className="flex flex-col gap-4">
              <GuestFiltersBar filters={filters} onChange={setFilters} />
              <p className="text-sm text-ink-muted" aria-live="polite">
                Showing {visible.length} of {guests.data.length} guests
              </p>
              {visible.length === 0 ? (
                <EmptyState title="No guests match these filters" />
              ) : (
                <GuestList guests={visible} onEdit={editor.openEdit} onDelete={editor.openDelete} />
              )}
            </section>
          )}
        </>
      )}

      <Dialog
        open={editor.editing !== null}
        title={editingGuest ? 'Edit guest' : 'Add a guest'}
        onClose={editor.closeEditor}
      >
        <GuestForm
          key={editingGuest?.id ?? 'new'}
          defaultValues={editingGuest ? guestToForm(editingGuest) : EMPTY_GUEST_FORM}
          submitLabel={editingGuest ? 'Save guest' : 'Add guest'}
          onCancel={editor.closeEditor}
          onSubmit={async (input) => {
            if (editingGuest) await mutations.update.mutateAsync({ id: editingGuest.id, input });
            else await mutations.create.mutateAsync(input);
            editor.closeEditor();
          }}
        />
      </Dialog>

      <Dialog
        open={isImporting}
        title="Import guests"
        onClose={() => {
          setIsImporting(false);
        }}
      >
        {isImporting && (
          <GuestImport
            onCancel={() => {
              setIsImporting(false);
            }}
            onImport={async (rows) => {
              await mutations.importMany.mutateAsync(rows);
              setIsImporting(false);
              setNotice(`${String(rows.length)} guest${rows.length === 1 ? '' : 's'} imported.`);
            }}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={editor.deleting !== null}
        title="Remove this guest?"
        message={`${editor.deleting?.fullName ?? ''} will be removed from your guest list.`}
        confirmLabel="Remove guest"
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
