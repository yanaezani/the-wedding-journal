import { MessageCircle, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { GUEST_CATEGORY_LABELS, RSVP_STATUS_LABELS, SIDE_LABELS } from '@/constants/labels';
import type { Guest, RsvpStatus } from '@/types/domain';
import { toWhatsAppNumber } from '@/utils/guests';

const RSVP_TONE: Record<RsvpStatus, 'neutral' | 'sage' | 'rose'> = {
  pending: 'neutral',
  attending: 'sage',
  declined: 'rose',
};

interface GuestListProps {
  guests: readonly Guest[];
  onEdit: (guest: Guest) => void;
  onDelete: (guest: Guest) => void;
}

const iconButton = 'inline-flex rounded-full p-2 text-ink-muted hover:bg-cream hover:text-ink';

function GuestActions({ guest, onEdit, onDelete }: { guest: Guest } & Omit<GuestListProps, 'guests'>) {
  const whatsapp = toWhatsAppNumber(guest.phone);
  return (
    <div className="flex justify-end">
      {whatsapp && (
        <a
          className={iconButton}
          href={`https://wa.me/${whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle aria-hidden="true" className="size-4" />
          <span className="sr-only">WhatsApp {guest.fullName} (opens in a new tab)</span>
        </a>
      )}
      <button
        type="button"
        className={iconButton}
        onClick={() => {
          onEdit(guest);
        }}
      >
        <Pencil aria-hidden="true" className="size-4" />
        <span className="sr-only">Edit {guest.fullName}</span>
      </button>
      <button
        type="button"
        className={iconButton}
        onClick={() => {
          onDelete(guest);
        }}
      >
        <Trash2 aria-hidden="true" className="size-4" />
        <span className="sr-only">Delete {guest.fullName}</span>
      </button>
    </div>
  );
}

/** Cards on small screens, a table from md up. */
export function GuestList({ guests, onEdit, onDelete }: GuestListProps) {
  return (
    <>
      <ul className="flex flex-col gap-3 md:hidden">
        {guests.map((guest) => (
          <li key={guest.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium">{guest.fullName}</p>
                <p className="text-xs text-ink-muted">
                  {SIDE_LABELS[guest.side]} · {GUEST_CATEGORY_LABELS[guest.category]}
                  {guest.companions > 0 && ` · +${String(guest.companions)}`}
                </p>
              </div>
              <Badge tone={RSVP_TONE[guest.rsvpStatus]}>{RSVP_STATUS_LABELS[guest.rsvpStatus]}</Badge>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="truncate text-xs text-ink-muted">
                {guest.invitationStatus === 'sent' ? 'Invitation sent' : 'Invitation not sent'}
              </p>
              <GuestActions guest={guest} onEdit={onEdit} onDelete={onDelete} />
            </div>
          </li>
        ))}
      </ul>

      <div className="relative hidden overflow-x-auto rounded-(--radius-card) border border-line bg-white md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Guest list</caption>
          <thead className="border-b border-line text-left text-xs tracking-wide text-ink-muted uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                Name
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Side
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Category
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Party size
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Invitation
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                RSVP
              </th>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {guests.map((guest) => (
              <tr key={guest.id}>
                <th scope="row" className="px-4 py-3 text-left font-medium">
                  {guest.fullName}
                  {guest.phone && <p className="text-xs font-normal text-ink-muted">{guest.phone}</p>}
                </th>
                <td className="px-4 py-3">{SIDE_LABELS[guest.side]}</td>
                <td className="px-4 py-3">{GUEST_CATEGORY_LABELS[guest.category]}</td>
                <td className="px-4 py-3 text-right tabular-nums">{1 + guest.companions}</td>
                <td className="px-4 py-3">{guest.invitationStatus === 'sent' ? 'Sent' : 'Not sent'}</td>
                <td className="px-4 py-3">
                  <Badge tone={RSVP_TONE[guest.rsvpStatus]}>{RSVP_STATUS_LABELS[guest.rsvpStatus]}</Badge>
                </td>
                <td className="px-2 py-3">
                  <GuestActions guest={guest} onEdit={onEdit} onDelete={onDelete} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
