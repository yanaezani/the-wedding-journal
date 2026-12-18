-- Workspace creation and partner invitation functions.
-- Errors are raised with a stable machine-readable message (e.g. 'invitation_expired')
-- that the frontend maps to friendly text in src/lib/errors.ts.

create or replace function private.raise_app_error(error_key text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception '%', error_key using errcode = 'P0001';
end;
$$;

-- ---------------------------------------------------------------------------
-- Default content seeded into every new wedding. These are generic starting
-- points the couple can edit or delete; nothing here is a legal requirement.
-- ---------------------------------------------------------------------------
create or replace function private.seed_wedding_defaults(
  target_wedding_id uuid,
  tunang_date date,
  nikah_date date,
  majlis_date date
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  nikah_category uuid;
  wedding_category uuid;
  after_category uuid;
begin
  insert into public.wedding_events (wedding_id, name, category, event_date, sort_order)
  values
    (target_wedding_id, 'Tunang', 'tunang', tunang_date, 1),
    (target_wedding_id, 'Nikah', 'nikah', nikah_date, 2),
    (target_wedding_id, 'Majlis', 'majlis', majlis_date, 3);

  insert into public.budget_categories (wedding_id, name, is_default, sort_order)
  select target_wedding_id, c.name, true, c.ord
  from unnest(array[
    'Tunang', 'Nikah', 'Majlis', 'Pelamin', 'Busana pengantin', 'Photography',
    'Videography', 'Catering', 'Makeup artist', 'Decoration', 'Venue',
    'Door gifts', 'Hantaran', 'Miscellaneous'
  ]) with ordinality as c(name, ord);

  insert into public.task_categories (wedding_id, name, sort_order)
  values (target_wedding_id, 'Nikah preparation', 1)
  returning id into nikah_category;
  insert into public.task_categories (wedding_id, name, sort_order)
  values (target_wedding_id, 'Wedding preparation', 2)
  returning id into wedding_category;
  insert into public.task_categories (wedding_id, name, sort_order)
  values (target_wedding_id, 'After nikah', 3)
  returning id into after_category;

  insert into public.preparation_tasks (wedding_id, category_id, title, sort_order)
  select target_wedding_id, nikah_category, t.title, t.ord
  from unnest(array[
    'Attend kursus kahwin',
    'Obtain kursus kahwin certificate',
    'Check marriage application requirements for our state',
    'Prepare identification documents',
    'Complete HIV screening / medical checkup',
    'Apply for kebenaran berkahwin',
    'Prepare wali information',
    'Confirm tok kadi / jurunikah',
    'Confirm nikah venue',
    'Prepare mas kahwin',
    'Prepare hantaran',
    'Arrange witnesses',
    'Confirm marriage registration requirements'
  ]) with ordinality as t(title, ord);

  insert into public.preparation_tasks (wedding_id, category_id, title, sort_order)
  select target_wedding_id, wedding_category, t.title, t.ord
  from unnest(array[
    'Book pelamin vendor',
    'Choose busana pengantin',
    'Book makeup artist',
    'Book photographer',
    'Book videographer',
    'Confirm catering',
    'Finalise guest list',
    'Prepare wedding invitations',
    'Prepare door gifts',
    'Confirm venue',
    'Arrange decorations',
    'Confirm vendor payments'
  ]) with ordinality as t(title, ord);

  insert into public.preparation_tasks (wedding_id, category_id, title, sort_order)
  select target_wedding_id, after_category, t.title, t.ord
  from unnest(array[
    'Collect marriage documents',
    'Store marriage certificate securely',
    'Update relevant personal records',
    'Organise wedding photographs and videos'
  ]) with ordinality as t(title, ord);
end;
$$;

create or replace function private.add_member_records(target_wedding_id uuid, member_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.savings (wedding_id, user_id) values (target_wedding_id, member_user_id)
  on conflict (wedding_id, user_id) do nothing;
  insert into public.notification_preferences (user_id, wedding_id) values (member_user_id, target_wedding_id)
  on conflict (user_id) do update set wedding_id = excluded.wedding_id;
$$;

-- ---------------------------------------------------------------------------
-- create_wedding: called once by the first partner after sign-up.
-- ---------------------------------------------------------------------------
create or replace function public.create_wedding(
  p_name text,
  p_my_role public.member_role,
  p_display_name text,
  p_bride_name text default '',
  p_groom_name text default '',
  p_tunang_date date default null,
  p_nikah_date date default null,
  p_majlis_date date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  new_wedding_id uuid;
begin
  if caller is null then
    perform private.raise_app_error('not_authenticated');
  end if;
  if exists (select 1 from public.wedding_members where user_id = caller) then
    perform private.raise_app_error('already_in_wedding');
  end if;
  if char_length(trim(coalesce(p_name, ''))) = 0 then
    perform private.raise_app_error('wedding_name_required');
  end if;

  insert into public.weddings (name, bride_name, groom_name, public_code)
  values (
    trim(p_name),
    trim(coalesce(p_bride_name, '')),
    trim(coalesce(p_groom_name, '')),
    encode(extensions.gen_random_bytes(8), 'hex')
  )
  returning id into new_wedding_id;

  insert into public.wedding_members (wedding_id, user_id, role, is_owner)
  values (new_wedding_id, caller, p_my_role, true);

  if char_length(trim(coalesce(p_display_name, ''))) > 0 then
    update public.profiles set display_name = left(trim(p_display_name), 80) where id = caller;
  end if;

  perform private.add_member_records(new_wedding_id, caller);
  perform private.seed_wedding_defaults(new_wedding_id, p_tunang_date, p_nikah_date, p_majlis_date);

  -- Seeding should not flood the activity feed; replace it with one entry.
  delete from public.activities where wedding_id = new_wedding_id;
  insert into public.activities (wedding_id, actor_id, action, entity_type, entity_id, summary)
  values (new_wedding_id, caller, 'created', 'weddings', new_wedding_id, 'Started the wedding journal');

  return new_wedding_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Partner invitations
-- ---------------------------------------------------------------------------
create or replace function private.hash_invitation_token(raw_token text)
returns bytea
language sql
immutable
set search_path = ''
as $$
  select extensions.digest(convert_to(raw_token, 'UTF8'), 'sha256');
$$;

create or replace function public.create_partner_invitation(
  p_email text,
  p_replace_existing boolean default false
)
returns table (invitation_id uuid, token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_member public.wedding_members;
  caller_email text;
  partner_role public.member_role;
  normalised_email text := lower(trim(coalesce(p_email, '')));
  raw_token text;
  new_id uuid;
  new_expiry timestamptz := now() + interval '7 days';
  recent_count integer;
begin
  if caller is null then
    perform private.raise_app_error('not_authenticated');
  end if;

  select * into caller_member from public.wedding_members where user_id = caller;
  if caller_member.id is null then
    perform private.raise_app_error('not_a_member');
  end if;

  if normalised_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(normalised_email) > 254 then
    perform private.raise_app_error('invalid_email');
  end if;

  select lower(u.email) into caller_email from auth.users u where u.id = caller;
  if caller_email = normalised_email then
    perform private.raise_app_error('cannot_invite_self');
  end if;

  -- Serialise invitation changes for this wedding.
  perform 1 from public.weddings w where w.id = caller_member.wedding_id for update;

  if (select count(*) from public.wedding_members m where m.wedding_id = caller_member.wedding_id) >= 2 then
    perform private.raise_app_error('wedding_full');
  end if;

  select count(*) into recent_count
  from public.wedding_invitations i
  where i.wedding_id = caller_member.wedding_id and i.created_at > now() - interval '24 hours';
  if recent_count >= 5 then
    perform private.raise_app_error('invitation_rate_limited');
  end if;

  update public.wedding_invitations i
  set status = 'expired'
  where i.wedding_id = caller_member.wedding_id and i.status = 'pending' and i.expires_at <= now();

  if exists (
    select 1 from public.wedding_invitations i
    where i.wedding_id = caller_member.wedding_id and i.status = 'pending'
  ) then
    if not p_replace_existing then
      perform private.raise_app_error('invitation_already_pending');
    end if;
    update public.wedding_invitations i
    set status = 'revoked'
    where i.wedding_id = caller_member.wedding_id and i.status = 'pending';
  end if;

  partner_role := case caller_member.role when 'bride' then 'groom' else 'bride' end;
  raw_token := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_');

  insert into public.wedding_invitations (wedding_id, email, role, token_hash, expires_at, invited_by)
  values (
    caller_member.wedding_id,
    normalised_email,
    partner_role,
    private.hash_invitation_token(raw_token),
    new_expiry,
    caller
  )
  returning id into new_id;

  return query select new_id, raw_token, new_expiry;
end;
$$;

create or replace function public.revoke_partner_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.wedding_invitations i
  set status = 'revoked'
  where i.id = p_invitation_id
    and i.status = 'pending'
    and private.is_wedding_member(i.wedding_id);
  if not found then
    perform private.raise_app_error('invitation_invalid');
  end if;
end;
$$;

create or replace function public.mark_partner_invitation_email_sent(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.wedding_invitations i
  set email_sent_at = now()
  where i.id = p_invitation_id
    and i.status = 'pending'
    and private.is_wedding_member(i.wedding_id);
end;
$$;

-- Lets the join page greet the invited partner before they sign in. Only the
-- holder of the 256-bit token can call it meaningfully; it returns the wedding
-- name, inviter's display name and a masked email, nothing else.
create or replace function public.get_partner_invitation_preview(p_token text)
returns table (
  wedding_name text,
  inviter_name text,
  invited_email_hint text,
  status public.invitation_status,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    w.name,
    coalesce(nullif(p.display_name, ''), 'Your partner'),
    left(i.email::text, 1) || '***@' || split_part(i.email::text, '@', 2),
    case when i.status = 'pending' and i.expires_at <= now() then 'expired'::public.invitation_status else i.status end,
    i.expires_at
  from public.wedding_invitations i
  join public.weddings w on w.id = i.wedding_id
  left join public.profiles p on p.id = i.invited_by
  where char_length(coalesce(p_token, '')) between 20 and 100
    and i.token_hash = private.hash_invitation_token(p_token);
$$;

create or replace function public.accept_partner_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_user record;
  invitation public.wedding_invitations;
  existing_wedding uuid;
begin
  if caller is null then
    perform private.raise_app_error('not_authenticated');
  end if;
  if char_length(coalesce(p_token, '')) not between 20 and 100 then
    perform private.raise_app_error('invitation_invalid');
  end if;

  select * into invitation
  from public.wedding_invitations i
  where i.token_hash = private.hash_invitation_token(p_token)
  for update;

  if invitation.id is null then
    perform private.raise_app_error('invitation_invalid');
  end if;

  select m.wedding_id into existing_wedding from public.wedding_members m where m.user_id = caller;

  if invitation.status = 'accepted' then
    if invitation.accepted_by = caller then
      return invitation.wedding_id;
    end if;
    perform private.raise_app_error('invitation_invalid');
  end if;
  if invitation.status = 'revoked' then
    perform private.raise_app_error('invitation_revoked');
  end if;
  -- Expiry is derived from expires_at; the status column is tidied up the next
  -- time an invitation is created.
  if invitation.status = 'expired' or invitation.expires_at <= now() then
    perform private.raise_app_error('invitation_expired');
  end if;

  select u.email, u.email_confirmed_at into caller_user from auth.users u where u.id = caller;
  if caller_user.email_confirmed_at is null then
    perform private.raise_app_error('email_not_confirmed');
  end if;
  if lower(caller_user.email) <> lower(invitation.email::text) then
    perform private.raise_app_error('invitation_email_mismatch');
  end if;
  if existing_wedding is not null then
    perform private.raise_app_error('already_in_wedding');
  end if;

  perform 1 from public.weddings w where w.id = invitation.wedding_id for update;
  if (select count(*) from public.wedding_members m where m.wedding_id = invitation.wedding_id) >= 2
     or exists (
       select 1 from public.wedding_members m
       where m.wedding_id = invitation.wedding_id and m.role = invitation.role
     ) then
    perform private.raise_app_error('wedding_full');
  end if;

  insert into public.wedding_members (wedding_id, user_id, role, is_owner)
  values (invitation.wedding_id, caller, invitation.role, false);

  perform private.add_member_records(invitation.wedding_id, caller);

  update public.wedding_invitations
  set status = 'accepted', accepted_by = caller, accepted_at = now()
  where id = invitation.id;

  insert into public.activities (wedding_id, actor_id, action, entity_type, entity_id, summary)
  values (invitation.wedding_id, caller, 'created', 'wedding_members', caller, 'Joined the wedding journal');

  if invitation.invited_by is not null then
    insert into public.notifications (wedding_id, user_id, category, title, body, link_path)
    values (
      invitation.wedding_id,
      invitation.invited_by,
      'partner_activity',
      'Your partner has joined',
      'Your partner accepted the invitation and can now plan with you.',
      '/app/settings'
    );
  end if;

  return invitation.wedding_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants: authenticated users may call workspace functions; guests may only
-- preview an invitation they hold a token for.
-- ---------------------------------------------------------------------------
revoke all on function public.create_wedding(text, public.member_role, text, text, text, date, date, date) from public, anon;
revoke all on function public.create_partner_invitation(text, boolean) from public, anon;
revoke all on function public.revoke_partner_invitation(uuid) from public, anon;
revoke all on function public.mark_partner_invitation_email_sent(uuid) from public, anon;
revoke all on function public.accept_partner_invitation(text) from public, anon;
revoke all on function public.get_partner_invitation_preview(text) from public;

grant execute on function public.create_wedding(text, public.member_role, text, text, text, date, date, date) to authenticated;
grant execute on function public.create_partner_invitation(text, boolean) to authenticated;
grant execute on function public.revoke_partner_invitation(uuid) to authenticated;
grant execute on function public.mark_partner_invitation_email_sent(uuid) to authenticated;
grant execute on function public.accept_partner_invitation(text) to authenticated;
grant execute on function public.get_partner_invitation_preview(text) to anon, authenticated;
