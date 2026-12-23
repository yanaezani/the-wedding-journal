import {
  GUEST_CATEGORY_LABELS,
  GUEST_INVITATION_STATUS_LABELS,
  RSVP_STATUS_LABELS,
  SIDE_LABELS,
} from '@/constants/labels';
import { guestSchema, type GuestInput } from '@/schemas/guest';
import type { Guest } from '@/types/domain';
import { parseCsv, toCsv, type CsvColumn } from '@/utils/csv';

export const MAX_IMPORT_ROWS = 1000;

export const GUEST_CSV_COLUMNS: readonly CsvColumn<Guest>[] = [
  { header: 'Full name', value: (guest) => guest.fullName },
  { header: 'Phone', value: (guest) => guest.phone },
  { header: 'Email', value: (guest) => guest.email },
  { header: 'Side', value: (guest) => (guest.side === 'bride' ? 'Bride' : 'Groom') },
  { header: 'Category', value: (guest) => GUEST_CATEGORY_LABELS[guest.category] },
  { header: 'Accompanying guests', value: (guest) => guest.companions },
  { header: 'RSVP', value: (guest) => RSVP_STATUS_LABELS[guest.rsvpStatus] },
  { header: 'Invitation', value: (guest) => GUEST_INVITATION_STATUS_LABELS[guest.invitationStatus] },
  { header: 'Dietary requirements', value: (guest) => guest.dietaryRequirements },
  { header: 'Notes', value: (guest) => guest.privateNotes },
];

export function guestsToCsv(guests: readonly Guest[]): string {
  return toCsv(guests, GUEST_CSV_COLUMNS);
}

const normalise = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, '');

/** Accepts the enum value, its label, or the label without punctuation ("Bride's side", "bride", "Bride"). */
function matchEnum<T extends string>(raw: string, labels: Record<T, string>, fallback: T): T | null {
  const value = normalise(raw);
  if (value === '') return fallback;
  for (const key of Object.keys(labels) as T[]) {
    if (normalise(key) === value || normalise(labels[key]) === value) return key;
  }
  return null;
}

const HEADER_ALIASES: Record<string, keyof GuestImportRow> = {
  fullname: 'fullName',
  name: 'fullName',
  nama: 'fullName',
  phone: 'phone',
  phonenumber: 'phone',
  telefon: 'phone',
  email: 'email',
  side: 'side',
  category: 'category',
  accompanyingguests: 'companions',
  companions: 'companions',
  rsvp: 'rsvpStatus',
  rsvpstatus: 'rsvpStatus',
  invitation: 'invitationStatus',
  invitationstatus: 'invitationStatus',
  dietaryrequirements: 'dietaryRequirements',
  dietary: 'dietaryRequirements',
  notes: 'privateNotes',
  privatenotes: 'privateNotes',
};

type GuestImportRow = Record<
  | 'fullName'
  | 'phone'
  | 'email'
  | 'side'
  | 'category'
  | 'companions'
  | 'rsvpStatus'
  | 'invitationStatus'
  | 'dietaryRequirements'
  | 'privateNotes',
  string
>;

export interface GuestImportResult {
  guests: GuestInput[];
  errors: { line: number; message: string }[];
}

export function parseGuestCsv(text: string): GuestImportResult {
  const rows = parseCsv(text);
  const [header, ...body] = rows;
  if (!header) return { guests: [], errors: [{ line: 1, message: 'The file is empty.' }] };

  const columnKeys = header.map((cell) => HEADER_ALIASES[normalise(cell)]);
  if (!columnKeys.includes('fullName')) {
    return { guests: [], errors: [{ line: 1, message: 'A "Full name" column is required.' }] };
  }
  if (body.length > MAX_IMPORT_ROWS) {
    return {
      guests: [],
      errors: [{ line: 1, message: `Import at most ${MAX_IMPORT_ROWS} guests at a time.` }],
    };
  }

  const result: GuestImportResult = { guests: [], errors: [] };
  body.forEach((cells, index) => {
    const line = index + 2;
    const row: GuestImportRow = {
      fullName: '',
      phone: '',
      email: '',
      side: '',
      category: '',
      companions: '',
      rsvpStatus: '',
      invitationStatus: '',
      dietaryRequirements: '',
      privateNotes: '',
    };
    columnKeys.forEach((key, column) => {
      if (key) row[key] = (cells[column] ?? '').trim().replace(/^'(?=[=+\-@])/, '');
    });

    const side = matchEnum(row.side, SIDE_LABELS, 'bride');
    const category = matchEnum(row.category, GUEST_CATEGORY_LABELS, 'others');
    const rsvpStatus = matchEnum(row.rsvpStatus, RSVP_STATUS_LABELS, 'pending');
    const invitationStatus = matchEnum(row.invitationStatus, GUEST_INVITATION_STATUS_LABELS, 'not_sent');
    if (!side || !category || !rsvpStatus || !invitationStatus) {
      result.errors.push({ line, message: 'Unknown side, category, RSVP or invitation value.' });
      return;
    }

    const parsed = guestSchema.safeParse({
      ...row,
      side,
      category,
      rsvpStatus,
      invitationStatus,
      companions: row.companions === '' ? '0' : row.companions,
    });
    if (parsed.success) {
      result.guests.push(parsed.data);
    } else {
      result.errors.push({ line, message: parsed.error.issues[0]?.message ?? 'Invalid row.' });
    }
  });
  return result;
}
