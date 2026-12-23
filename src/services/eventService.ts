import { raise } from '@/lib/errors';
import { supabase } from '@/lib/supabase/client';
import type { EventInput } from '@/schemas/event';
import type { Tables } from '@/types/database';
import type { WeddingEventDetails } from '@/types/domain';

function toEvent(row: Tables<'wedding_events'>): WeddingEventDetails {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    eventDate: row.event_date,
    startTime: row.start_time,
    endTime: row.end_time,
    venue: row.venue,
    address: row.address,
    mapsUrl: row.maps_url,
    status: row.status,
    isPublic: row.is_public,
    sortOrder: row.sort_order,
    expectedGuests: row.expected_guests,
    estimatedBudget: row.estimated_budget,
    description: row.description,
    privateNotes: row.private_notes,
  };
}

function toColumns(input: EventInput) {
  return {
    name: input.name,
    category: input.category,
    event_date: input.eventDate,
    start_time: input.startTime,
    end_time: input.endTime,
    venue: input.venue,
    address: input.address,
    maps_url: input.mapsUrl,
    expected_guests: input.expectedGuests,
    estimated_budget: input.estimatedBudget,
    description: input.description,
    status: input.status,
    private_notes: input.privateNotes,
    is_public: input.isPublic,
  };
}

/** Events ordered chronologically; undated events last, in their configured order. */
export async function listEvents(weddingId: string): Promise<WeddingEventDetails[]> {
  const { data, error } = await supabase
    .from('wedding_events')
    .select('*')
    .eq('wedding_id', weddingId)
    .order('event_date', { nullsFirst: false })
    .order('start_time', { nullsFirst: false })
    .order('sort_order');
  if (error) raise(error);
  return data.map(toEvent);
}

export async function createEvent(weddingId: string, input: EventInput): Promise<void> {
  const { error } = await supabase
    .from('wedding_events')
    .insert({ wedding_id: weddingId, ...toColumns(input) });
  if (error) raise(error);
}

export async function updateEvent(eventId: string, input: EventInput): Promise<void> {
  const { error } = await supabase.from('wedding_events').update(toColumns(input)).eq('id', eventId);
  if (error) raise(error);
}

export async function deleteEvent(eventId: string): Promise<void> {
  const { error } = await supabase.from('wedding_events').delete().eq('id', eventId);
  if (error) raise(error);
}
