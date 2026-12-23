import { raise } from '@/lib/errors';
import { supabase } from '@/lib/supabase/client';
import type { GuestInput } from '@/schemas/guest';
import type { Tables } from '@/types/database';
import type { Guest } from '@/types/domain';

const IMPORT_BATCH_SIZE = 200;

function toGuest(row: Tables<'guests'>): Guest {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    category: row.category,
    side: row.side,
    companions: row.companions,
    rsvpStatus: row.rsvp_status,
    invitationStatus: row.invitation_status,
    dietaryRequirements: row.dietary_requirements,
    privateNotes: row.private_notes,
  };
}

function toColumns(input: GuestInput) {
  return {
    full_name: input.fullName,
    phone: input.phone === '' ? null : input.phone,
    email: input.email === '' ? null : input.email,
    category: input.category,
    side: input.side,
    companions: input.companions,
    rsvp_status: input.rsvpStatus,
    invitation_status: input.invitationStatus,
    dietary_requirements: input.dietaryRequirements,
    private_notes: input.privateNotes,
  };
}

export async function listGuests(weddingId: string): Promise<Guest[]> {
  const { data, error } = await supabase
    .from('guests')
    .select('*')
    .eq('wedding_id', weddingId)
    .order('full_name');
  if (error) raise(error);
  return data.map(toGuest);
}

export async function createGuest(weddingId: string, input: GuestInput): Promise<void> {
  const { error } = await supabase.from('guests').insert({ wedding_id: weddingId, ...toColumns(input) });
  if (error) raise(error);
}

export async function updateGuest(guestId: string, input: GuestInput): Promise<void> {
  const { error } = await supabase.from('guests').update(toColumns(input)).eq('id', guestId);
  if (error) raise(error);
}

export async function deleteGuest(guestId: string): Promise<void> {
  const { error } = await supabase.from('guests').delete().eq('id', guestId);
  if (error) raise(error);
}

/** Inserts guests in batches; each batch is atomic. Returns how many were saved. */
export async function importGuests(weddingId: string, guests: readonly GuestInput[]): Promise<number> {
  let saved = 0;
  for (let start = 0; start < guests.length; start += IMPORT_BATCH_SIZE) {
    const batch = guests.slice(start, start + IMPORT_BATCH_SIZE).map((guest) => ({
      wedding_id: weddingId,
      ...toColumns(guest),
    }));
    const { error } = await supabase.from('guests').insert(batch);
    if (error) raise(error);
    saved += batch.length;
  }
  return saved;
}
