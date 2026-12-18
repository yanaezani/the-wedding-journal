-- Activity log and notifications. Activities are written only by triggers.

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action public.activity_action not null,
  entity_type text not null check (char_length(entity_type) <= 60),
  entity_id uuid,
  summary text not null check (char_length(summary) <= 300),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activities_wedding_recent_idx on public.activities (wedding_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  category public.notification_category not null,
  title text not null check (char_length(title) <= 160),
  body text not null default '' check (char_length(body) <= 1000),
  link_path text check (link_path is null or (link_path ~ '^/app(/|$)' and char_length(link_path) <= 300)),
  entity_type text check (char_length(entity_type) <= 60),
  entity_id uuid,
  -- Prevents the reminder job from creating the same reminder twice.
  dedupe_key text check (char_length(dedupe_key) <= 200),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_dedupe_unique unique (user_id, dedupe_key)
);
create index notifications_user_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;
create index notifications_user_recent_idx on public.notifications (user_id, created_at desc);

create table public.notification_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  task_reminders boolean not null default true,
  payment_reminders boolean not null default true,
  event_reminders boolean not null default true,
  partner_activity boolean not null default true,
  rsvp_updates boolean not null default true,
  gift_updates boolean not null default true,
  browser_push boolean not null default false,
  email_enabled boolean not null default false,
  reminder_days_before smallint not null default 3 check (reminder_days_before between 0 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger notification_preferences_touch_updated_at
  before update on public.notification_preferences
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Generic activity trigger.
-- TG_ARGV[0] = human label for the entity, TG_ARGV[1] = column used as the record title.
-- ---------------------------------------------------------------------------
create or replace function private.log_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  entity_label text := tg_argv[0];
  title_column text := tg_argv[1];
  row_data jsonb;
  old_data jsonb;
  record_title text;
  activity public.activity_action;
begin
  if tg_op = 'DELETE' then
    row_data := to_jsonb(old);
    activity := 'deleted';
  else
    row_data := to_jsonb(new);
    activity := case when tg_op = 'INSERT' then 'created' else 'updated' end;
  end if;

  if tg_op = 'UPDATE' then
    old_data := to_jsonb(old);
    -- Skip no-op updates (only audit columns changed).
    if (row_data - array['updated_at', 'updated_by', 'current_amount'])
       = (old_data - array['updated_at', 'updated_by', 'current_amount']) then
      return null;
    end if;
    if row_data ->> 'status' = 'completed' and old_data ->> 'status' is distinct from 'completed' then
      activity := 'completed';
    end if;
  end if;

  record_title := left(coalesce(nullif(row_data ->> title_column, ''), entity_label), 200);

  insert into public.activities (wedding_id, actor_id, action, entity_type, entity_id, summary)
  values (
    (row_data ->> 'wedding_id')::uuid,
    auth.uid(),
    activity,
    tg_table_name,
    (row_data ->> 'id')::uuid,
    left(initcap(activity::text) || ' ' || entity_label || ': ' || record_title, 300)
  );

  return null;
end;
$$;

do $$
declare
  spec text[];
begin
  foreach spec slice 1 in array array[
    array['wedding_events', 'event', 'name'],
    array['savings', 'savings', 'notes'],
    array['savings_transactions', 'savings contribution', 'note'],
    array['budget_categories', 'budget category', 'name'],
    array['expenses', 'expense', 'description'],
    array['guests', 'guest', 'full_name'],
    array['preparation_tasks', 'task', 'title'],
    array['inspirations', 'inspiration', 'title'],
    array['vendors', 'vendor', 'business_name'],
    array['vendor_payments', 'vendor payment', 'label'],
    array['documents', 'document', 'title'],
    array['gift_items', 'gift registry item', 'name'],
    array['calendar_events', 'calendar entry', 'title']
  ]
  loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function private.log_activity(%L, %L)',
      spec[1] || '_activity', spec[1], spec[2], spec[3]
    );
  end loop;
end;
$$;

-- Wedding-level changes (e.g. date or publishing settings) are logged too.
create or replace function private.log_wedding_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (to_jsonb(new) - array['updated_at', 'updated_by']) = (to_jsonb(old) - array['updated_at', 'updated_by']) then
    return null;
  end if;
  insert into public.activities (wedding_id, actor_id, action, entity_type, entity_id, summary)
  values (new.id, auth.uid(), 'updated', 'weddings', new.id, 'Updated wedding details');
  return null;
end;
$$;

create trigger weddings_activity
  after update on public.weddings
  for each row execute function private.log_wedding_activity();
