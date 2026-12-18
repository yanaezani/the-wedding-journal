-- Foundation: extensions, private helper schema, shared enums and trigger helpers.
-- The `private` schema is not exposed through the Data API (see config.toml),
-- so functions here can only be called from SQL (policies, triggers, RPCs).

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('bride', 'groom');
create type public.invitation_status as enum ('pending', 'accepted', 'revoked', 'expired');
create type public.event_status as enum ('planning', 'confirmed', 'completed', 'cancelled');
create type public.wedding_side as enum ('bride', 'groom');
create type public.payer as enum ('bride', 'groom', 'shared');
create type public.payment_status as enum ('unpaid', 'partially_paid', 'paid');
create type public.payment_method as enum ('cash', 'bank_transfer', 'card', 'ewallet', 'cheque', 'other');
create type public.guest_category as enum ('family', 'relatives', 'friends', 'colleagues', 'others');
create type public.rsvp_status as enum ('pending', 'attending', 'declined');
create type public.guest_invitation_status as enum ('not_sent', 'sent');
create type public.task_status as enum ('not_started', 'in_progress', 'completed');
create type public.task_priority as enum ('low', 'medium', 'high');
create type public.inspiration_category as enum (
  'pelamin_design', 'busana_pengantin', 'makeup', 'decoration', 'hantaran',
  'door_gifts', 'wedding_theme', 'photography', 'others'
);
create type public.vendor_category as enum (
  'pelamin', 'busana_pengantin', 'photographer', 'videographer', 'makeup_artist',
  'catering', 'venue', 'decoration', 'door_gifts', 'wedding_planner', 'others'
);
create type public.vendor_status as enum (
  'researching', 'contacted', 'quotation_received', 'shortlisted', 'booked', 'completed', 'cancelled'
);
create type public.document_category as enum (
  'kursus_kahwin_certificate', 'medical_checkup', 'marriage_application',
  'identification_documents', 'vendor_quotations', 'payment_receipts', 'contracts', 'others'
);
create type public.reservation_status as enum ('reserved', 'cancelled');
create type public.calendar_category as enum (
  'wedding_event', 'preparation_deadline', 'vendor_appointment', 'payment_deadline',
  'medical_checkup', 'kursus_kahwin', 'reminder', 'other'
);
create type public.guestbook_status as enum ('pending', 'approved', 'rejected');
create type public.notification_category as enum (
  'task_deadline', 'task_overdue', 'payment_reminder', 'event_upcoming',
  'partner_activity', 'rsvp_received', 'gift_reserved', 'preparation_reminder', 'system'
);
create type public.activity_action as enum ('created', 'updated', 'deleted', 'completed');

-- ---------------------------------------------------------------------------
-- Trigger helpers
-- ---------------------------------------------------------------------------

-- Keeps created_by / updated_by / updated_at trustworthy regardless of what the
-- client sends, and makes wedding_id immutable so rows cannot be moved between
-- workspaces.
create or replace function private.set_audit_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.updated_at := now();
    new.created_by := coalesce(auth.uid(), new.created_by);
    new.updated_by := coalesce(auth.uid(), new.updated_by);
  else
    if new.wedding_id is distinct from old.wedding_id then
      raise exception 'wedding_id cannot be changed' using errcode = '42501';
    end if;
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.updated_at := now();
    new.updated_by := coalesce(auth.uid(), new.updated_by);
  end if;
  return new;
end;
$$;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
