-- Workspace core: profiles, weddings, members, partner invitations.

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  avatar_path text check (char_length(avatar_path) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), ''), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- weddings (the shared workspace + public invitation settings)
-- ---------------------------------------------------------------------------
create table public.weddings (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  bride_name text not null default '' check (char_length(bride_name) <= 80),
  groom_name text not null default '' check (char_length(groom_name) <= 80),
  currency char(3) not null default 'MYR',
  timezone text not null default 'Asia/Kuala_Lumpur',
  state_code text check (char_length(state_code) <= 40),
  budget_target numeric(12, 2) check (budget_target >= 0),
  -- Public invitation settings. Only exposed through public_* functions.
  public_code text not null unique check (public_code ~ '^[a-z0-9-]{6,64}$'),
  is_published boolean not null default false,
  invitation_message text not null default '' check (char_length(invitation_message) <= 2000),
  dress_code text not null default '' check (char_length(dress_code) <= 200),
  additional_info text not null default '' check (char_length(additional_info) <= 2000),
  rsvp_enabled boolean not null default true,
  rsvp_max_companions smallint not null default 2 check (rsvp_max_companions between 0 and 20),
  registry_enabled boolean not null default false,
  guestbook_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null
);

-- weddings has no wedding_id column, so it gets its own audit trigger.
create or replace function private.set_wedding_audit_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(auth.uid(), new.created_by);
    new.updated_by := new.created_by;
  else
    new.created_at := old.created_at;
    new.created_by := old.created_by;
    new.updated_at := now();
    new.updated_by := coalesce(auth.uid(), new.updated_by);
  end if;
  return new;
end;
$$;

create trigger weddings_audit
  before insert or update on public.weddings
  for each row execute function private.set_wedding_audit_fields();

-- ---------------------------------------------------------------------------
-- wedding_members
-- ---------------------------------------------------------------------------
create table public.wedding_members (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null,
  is_owner boolean not null default false,
  joined_at timestamptz not null default now(),
  -- One wedding per account (see ARCHITECTURE.md D2).
  constraint wedding_members_user_unique unique (user_id),
  -- One bride and one groom per wedding.
  constraint wedding_members_role_unique unique (wedding_id, role)
);

create index wedding_members_wedding_idx on public.wedding_members (wedding_id);

-- ---------------------------------------------------------------------------
-- Membership helpers used by every RLS policy.
-- SECURITY DEFINER avoids recursive RLS on wedding_members.
-- ---------------------------------------------------------------------------
create or replace function private.is_wedding_member(target_wedding_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.wedding_members m
    where m.wedding_id = target_wedding_id
      and m.user_id = auth.uid()
  );
$$;

create or replace function private.current_wedding_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.wedding_id from public.wedding_members m where m.user_id = auth.uid();
$$;

create or replace function private.shares_wedding_with(other_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.wedding_members mine
    join public.wedding_members theirs on theirs.wedding_id = mine.wedding_id
    where mine.user_id = auth.uid()
      and theirs.user_id = other_user_id
  );
$$;

revoke all on function private.is_wedding_member(uuid) from public;
revoke all on function private.current_wedding_id() from public;
revoke all on function private.shares_wedding_with(uuid) from public;
grant execute on function private.is_wedding_member(uuid) to authenticated;
grant execute on function private.current_wedding_id() to authenticated;
grant execute on function private.shares_wedding_with(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- wedding_invitations (partner invitations)
-- ---------------------------------------------------------------------------
create table public.wedding_invitations (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  email extensions.citext not null check (char_length(email) between 3 and 254 and email like '%_@_%'),
  role public.member_role not null,
  -- SHA-256 of the raw token. The raw token is only ever shown to the inviter once.
  token_hash bytea not null unique,
  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null,
  invited_by uuid references auth.users (id) on delete set null,
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Only one live invitation per wedding at a time (duplicate prevention).
create unique index wedding_invitations_one_pending
  on public.wedding_invitations (wedding_id)
  where status = 'pending';

create index wedding_invitations_wedding_idx on public.wedding_invitations (wedding_id, created_at desc);

create trigger wedding_invitations_touch_updated_at
  before update on public.wedding_invitations
  for each row execute function private.touch_updated_at();
