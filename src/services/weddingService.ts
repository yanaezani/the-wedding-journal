import { AppError, raise } from '@/lib/errors';
import { supabase } from '@/lib/supabase/client';
import type { CreateWeddingValues, WeddingProfileValues } from '@/schemas/wedding';
import type { Tables } from '@/types/database';
import type { Wedding, WeddingEvent, WeddingMember, Workspace } from '@/types/domain';

function toWedding(row: Tables<'weddings'>): Wedding {
  return {
    id: row.id,
    name: row.name,
    brideName: row.bride_name,
    groomName: row.groom_name,
    currency: row.currency,
    timezone: row.timezone,
    publicCode: row.public_code,
    isPublished: row.is_published,
  };
}

function toWeddingEvent(row: Tables<'wedding_events'>): WeddingEvent {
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
  };
}

/** Loads the signed-in user's workspace, or null when they have not created or joined one yet. */
export async function getWorkspace(userId: string): Promise<Workspace | null> {
  const { data: membership, error: membershipError } = await supabase
    .from('wedding_members')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (membershipError) raise(membershipError);
  if (!membership) return null;

  const [weddingResult, membersResult] = await Promise.all([
    supabase.from('weddings').select('*').eq('id', membership.wedding_id).single(),
    supabase.from('wedding_members').select('*').eq('wedding_id', membership.wedding_id).order('joined_at'),
  ]);
  if (weddingResult.error) raise(weddingResult.error);
  if (membersResult.error) raise(membersResult.error);

  const memberRows = membersResult.data;
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('*')
    .in(
      'id',
      memberRows.map((member) => member.user_id),
    );
  if (profilesError) raise(profilesError);

  const nameByUser = new Map(profiles.map((profile) => [profile.id, profile.display_name]));
  const members: WeddingMember[] = memberRows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    role: row.role,
    isOwner: row.is_owner,
    joinedAt: row.joined_at,
    displayName: nameByUser.get(row.user_id) ?? '',
  }));

  const currentMember = members.find((member) => member.userId === userId);
  if (!currentMember) throw new AppError('not_a_member');

  return {
    wedding: toWedding(weddingResult.data),
    members,
    currentMember,
    partner: members.find((member) => member.userId !== userId) ?? null,
  };
}

const emptyToNull = (value: string): string | null => (value === '' ? null : value);

export async function createWedding(values: CreateWeddingValues): Promise<string> {
  const { data, error } = await supabase.rpc('create_wedding', {
    p_name: values.weddingName,
    p_my_role: values.myRole,
    p_display_name: values.myDisplayName,
    p_bride_name: values.brideName,
    p_groom_name: values.groomName,
    p_tunang_date: emptyToNull(values.tunangDate),
    p_nikah_date: emptyToNull(values.nikahDate),
    p_majlis_date: emptyToNull(values.majlisDate),
  });
  if (error) raise(error);
  return data;
}

export async function updateWeddingProfile(weddingId: string, values: WeddingProfileValues): Promise<void> {
  const { error } = await supabase
    .from('weddings')
    .update({ name: values.name, bride_name: values.brideName, groom_name: values.groomName })
    .eq('id', weddingId);
  if (error) raise(error);
}

export async function listWeddingEvents(weddingId: string): Promise<WeddingEvent[]> {
  const { data, error } = await supabase
    .from('wedding_events')
    .select('*')
    .eq('wedding_id', weddingId)
    .order('sort_order')
    .order('event_date', { nullsFirst: false });
  if (error) raise(error);
  return data.map(toWeddingEvent);
}
