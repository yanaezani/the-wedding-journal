-- Row Level Security. Deny by default, allow by membership, publish by function.

-- ---------------------------------------------------------------------------
-- 1. Guests (anon) get no direct table access at all, now or in future tables.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon, public;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon, public;

-- ---------------------------------------------------------------------------
-- 2. Enable RLS everywhere.
-- ---------------------------------------------------------------------------
do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Workspace tables: full CRUD for members of the wedding.
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'wedding_events', 'savings', 'savings_transactions', 'budget_categories', 'expenses',
    'guests', 'guest_rsvp_events', 'task_categories', 'preparation_tasks', 'inspirations',
    'vendors', 'vendor_payments', 'documents', 'gift_items', 'calendar_events'
  ]
  loop
    execute format(
      'create policy "Members manage %1$s" on public.%1$I
         for all to authenticated
         using ((select private.is_wedding_member(wedding_id)))
         with check ((select private.is_wedding_member(wedding_id)))',
      t
    );
  end loop;
end;
$$;

-- Savings rows: both partners can see both rows, but the row must belong to a member.
create or replace function private.is_member_user(target_wedding_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.wedding_members m
    where m.wedding_id = target_wedding_id and m.user_id = target_user_id
  );
$$;
revoke all on function private.is_member_user(uuid, uuid) from public;
grant execute on function private.is_member_user(uuid, uuid) to authenticated;

create policy "Savings belong to a member" on public.savings
  as restrictive
  for all to authenticated
  using (true)
  with check ((select private.is_member_user(wedding_id, user_id)));

-- Tasks and calendar entries may only be assigned to members of the same wedding.
create policy "Tasks assigned to members" on public.preparation_tasks
  as restrictive
  for all to authenticated
  using (true)
  with check (assigned_to is null or (select private.is_member_user(wedding_id, assigned_to)));

create policy "Calendar assigned to members" on public.calendar_events
  as restrictive
  for all to authenticated
  using (true)
  with check (assigned_to is null or (select private.is_member_user(wedding_id, assigned_to)));

-- ---------------------------------------------------------------------------
-- 4. Special cases
-- ---------------------------------------------------------------------------

-- profiles: yourself and your partner.
create policy "Read own and partner profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.shares_wedding_with(id)));

create policy "Update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- weddings: members read and update. Creation/deletion only through functions.
create policy "Members read wedding" on public.weddings
  for select to authenticated
  using ((select private.is_wedding_member(id)));

create policy "Members update wedding" on public.weddings
  for update to authenticated
  using ((select private.is_wedding_member(id)))
  with check ((select private.is_wedding_member(id)));

-- wedding_members: read co-members. Writes only through functions.
create policy "Members read members" on public.wedding_members
  for select to authenticated
  using ((select private.is_wedding_member(wedding_id)));

-- wedding_invitations: read only, and never the token hash.
create policy "Members read invitations" on public.wedding_invitations
  for select to authenticated
  using ((select private.is_wedding_member(wedding_id)));

revoke all on public.wedding_invitations from authenticated;
grant select (
  id, wedding_id, email, role, status, expires_at, invited_by,
  accepted_by, accepted_at, email_sent_at, created_at, updated_at
) on public.wedding_invitations to authenticated;

-- Public submissions: members read and moderate; inserts only via public_* functions.
create policy "Members read RSVPs" on public.guest_rsvps
  for select to authenticated using ((select private.is_wedding_member(wedding_id)));
create policy "Members update RSVPs" on public.guest_rsvps
  for update to authenticated
  using ((select private.is_wedding_member(wedding_id)))
  with check ((select private.is_wedding_member(wedding_id)));
create policy "Members delete RSVPs" on public.guest_rsvps
  for delete to authenticated using ((select private.is_wedding_member(wedding_id)));

create policy "Members read reservations" on public.gift_reservations
  for select to authenticated using ((select private.is_wedding_member(wedding_id)));
create policy "Members update reservations" on public.gift_reservations
  for update to authenticated
  using ((select private.is_wedding_member(wedding_id)))
  with check ((select private.is_wedding_member(wedding_id)));
create policy "Members delete reservations" on public.gift_reservations
  for delete to authenticated using ((select private.is_wedding_member(wedding_id)));

create policy "Members read guestbook" on public.guestbook_messages
  for select to authenticated using ((select private.is_wedding_member(wedding_id)));
create policy "Members moderate guestbook" on public.guestbook_messages
  for update to authenticated
  using ((select private.is_wedding_member(wedding_id)))
  with check ((select private.is_wedding_member(wedding_id)));
create policy "Members delete guestbook" on public.guestbook_messages
  for delete to authenticated using ((select private.is_wedding_member(wedding_id)));

-- Activities: read only (trigger-written).
create policy "Members read activities" on public.activities
  for select to authenticated using ((select private.is_wedding_member(wedding_id)));

-- Notifications: only the recipient. Created by backend jobs/triggers.
create policy "Read own notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Mark own notifications" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "Delete own notifications" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()));

-- Recipients may only change read_at, nothing else.
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "Manage own notification preferences" on public.notification_preferences
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.is_wedding_member(wedding_id)));

-- public_rate_limits: no policies; only SECURITY DEFINER functions touch it.
revoke all on public.public_rate_limits from authenticated;

-- Tables written only by functions: remove write privileges as a second layer.
revoke insert, delete on public.weddings from authenticated;
revoke insert, update, delete on public.wedding_members from authenticated;
revoke insert, update, delete on public.activities from authenticated;
revoke insert on public.notifications from authenticated;
revoke insert on public.guest_rsvps, public.gift_reservations, public.guestbook_messages from authenticated;
revoke insert, delete on public.profiles from authenticated;

-- Members may only change a reservation's status (e.g. cancel it), never its
-- item or quantity, so availability rules cannot be bypassed.
revoke update on public.gift_reservations from authenticated;
grant update (status) on public.gift_reservations to authenticated;
