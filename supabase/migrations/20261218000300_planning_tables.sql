-- Planning tables. Every table is scoped by wedding_id. References between
-- workspace tables use composite foreign keys (wedding_id, x_id) so the
-- database guarantees a row can only point at rows in the same wedding.

-- ---------------------------------------------------------------------------
-- Wedding events (Tunang, Nikah, Majlis + custom)
-- ---------------------------------------------------------------------------
create table public.wedding_events (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  category text not null default 'other' check (category in ('tunang', 'nikah', 'majlis', 'other')),
  event_date date,
  start_time time,
  end_time time,
  venue text not null default '' check (char_length(venue) <= 200),
  address text not null default '' check (char_length(address) <= 500),
  maps_url text check (maps_url is null or (maps_url ~* '^https://' and char_length(maps_url) <= 2000)),
  expected_guests integer check (expected_guests >= 0),
  estimated_budget numeric(12, 2) check (estimated_budget >= 0),
  description text not null default '' check (char_length(description) <= 2000),
  status public.event_status not null default 'planning',
  private_notes text not null default '' check (char_length(private_notes) <= 4000),
  is_public boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint wedding_events_wedding_id_id_key unique (wedding_id, id),
  constraint wedding_events_time_order check (end_time is null or start_time is null or end_time > start_time)
);
create index wedding_events_date_idx on public.wedding_events (wedding_id, event_date);

-- ---------------------------------------------------------------------------
-- Savings
-- ---------------------------------------------------------------------------
create table public.savings (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  opening_balance numeric(12, 2) not null default 0 check (opening_balance >= 0),
  -- Maintained by trigger: opening_balance + sum(savings_transactions.amount).
  current_amount numeric(12, 2) not null default 0,
  monthly_contribution numeric(12, 2) not null default 0 check (monthly_contribution >= 0),
  target_amount numeric(12, 2) not null default 0 check (target_amount >= 0),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint savings_wedding_user_key unique (wedding_id, user_id),
  constraint savings_wedding_id_id_key unique (wedding_id, id)
);

create table public.savings_transactions (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  savings_id uuid not null,
  amount numeric(12, 2) not null check (amount <> 0),
  transaction_date date not null default current_date,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  foreign key (wedding_id, savings_id) references public.savings (wedding_id, id) on delete cascade
);
create index savings_transactions_savings_idx on public.savings_transactions (savings_id, transaction_date desc);

-- ---------------------------------------------------------------------------
-- Budget and expenses
-- ---------------------------------------------------------------------------
create table public.budget_categories (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  estimated_amount numeric(12, 2) not null default 0 check (estimated_amount >= 0),
  notes text not null default '' check (char_length(notes) <= 2000),
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint budget_categories_wedding_id_id_key unique (wedding_id, id)
);
create unique index budget_categories_name_unique on public.budget_categories (wedding_id, lower(name));

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  category_id uuid not null,
  description text not null check (char_length(trim(description)) between 1 and 200),
  amount numeric(12, 2) not null check (amount >= 0),
  amount_paid numeric(12, 2) not null default 0 check (amount_paid >= 0),
  due_date date,
  payment_date date,
  paid_by public.payer not null default 'shared',
  payment_method public.payment_method,
  payment_status public.payment_status not null default 'unpaid',
  receipt_path text check (char_length(receipt_path) <= 500),
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint expenses_wedding_id_id_key unique (wedding_id, id),
  constraint expenses_paid_not_more_than_amount check (amount_paid <= amount),
  foreign key (wedding_id, category_id) references public.budget_categories (wedding_id, id) on delete restrict
);
create index expenses_category_idx on public.expenses (wedding_id, category_id);
create index expenses_due_idx on public.expenses (wedding_id, due_date) where payment_status <> 'paid';

-- Derived per-category figures; security_invoker keeps the caller's RLS.
create view public.budget_category_summary
with (security_invoker = true)
as
select
  c.id as category_id,
  c.wedding_id,
  c.name,
  c.estimated_amount,
  coalesce(sum(e.amount), 0)::numeric(12, 2) as actual_amount,
  coalesce(sum(e.amount_paid), 0)::numeric(12, 2) as paid_amount,
  (coalesce(sum(e.amount), 0) - coalesce(sum(e.amount_paid), 0))::numeric(12, 2) as outstanding_amount
from public.budget_categories c
left join public.expenses e on e.category_id = c.id and e.wedding_id = c.wedding_id
group by c.id;

-- ---------------------------------------------------------------------------
-- Guests and RSVPs
-- ---------------------------------------------------------------------------
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  phone text check (char_length(phone) <= 30),
  email extensions.citext check (char_length(email) <= 254),
  category public.guest_category not null default 'others',
  side public.wedding_side not null,
  companions smallint not null default 0 check (companions between 0 and 50),
  rsvp_status public.rsvp_status not null default 'pending',
  invitation_status public.guest_invitation_status not null default 'not_sent',
  dietary_requirements text not null default '' check (char_length(dietary_requirements) <= 500),
  private_notes text not null default '' check (char_length(private_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint guests_wedding_id_id_key unique (wedding_id, id)
);
create index guests_side_idx on public.guests (wedding_id, side);
create index guests_name_idx on public.guests (wedding_id, lower(full_name));

create table public.guest_rsvps (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  guest_id uuid,
  guest_name text not null check (char_length(trim(guest_name)) between 1 and 120),
  phone text check (char_length(phone) <= 30),
  attending boolean not null,
  companions smallint not null default 0 check (companions between 0 and 20),
  dietary_requirements text not null default '' check (char_length(dietary_requirements) <= 500),
  message text not null default '' check (char_length(message) <= 1000),
  -- Normalised phone, or name when no phone, used to block duplicate submissions.
  dedupe_key text not null check (char_length(dedupe_key) between 1 and 160),
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint guest_rsvps_wedding_id_id_key unique (wedding_id, id),
  constraint guest_rsvps_dedupe_unique unique (wedding_id, dedupe_key),
  foreign key (wedding_id, guest_id) references public.guests (wedding_id, id) on delete set null (guest_id)
);
create index guest_rsvps_submitted_idx on public.guest_rsvps (wedding_id, submitted_at desc);

create table public.guest_rsvp_events (
  wedding_id uuid not null,
  rsvp_id uuid not null,
  event_id uuid not null,
  primary key (rsvp_id, event_id),
  foreign key (wedding_id, rsvp_id) references public.guest_rsvps (wedding_id, id) on delete cascade,
  foreign key (wedding_id, event_id) references public.wedding_events (wedding_id, id) on delete cascade
);
create index guest_rsvp_events_event_idx on public.guest_rsvp_events (wedding_id, event_id);

-- ---------------------------------------------------------------------------
-- Preparation checklist
-- ---------------------------------------------------------------------------
create table public.task_categories (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint task_categories_wedding_id_id_key unique (wedding_id, id)
);
create unique index task_categories_name_unique on public.task_categories (wedding_id, lower(name));

create table public.preparation_tasks (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  category_id uuid,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 4000),
  -- null = shared between both partners.
  assigned_to uuid references auth.users (id) on delete set null,
  due_date date,
  priority public.task_priority not null default 'medium',
  status public.task_status not null default 'not_started',
  completed_at timestamptz,
  notes text not null default '' check (char_length(notes) <= 4000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint preparation_tasks_wedding_id_id_key unique (wedding_id, id),
  foreign key (wedding_id, category_id) references public.task_categories (wedding_id, id) on delete set null (category_id)
);
create index preparation_tasks_due_idx on public.preparation_tasks (wedding_id, status, due_date);

create or replace function private.set_task_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status <> 'completed') then
    new.completed_at := now();
  elsif new.status <> 'completed' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger preparation_tasks_completed_at
  before insert or update of status on public.preparation_tasks
  for each row execute function private.set_task_completed_at();

-- ---------------------------------------------------------------------------
-- Inspiration moodboard
-- ---------------------------------------------------------------------------
create table public.inspirations (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  category public.inspiration_category not null default 'others',
  title text not null default '' check (char_length(title) <= 120),
  description text not null default '' check (char_length(description) <= 2000),
  image_path text check (char_length(image_path) <= 500),
  image_url text check (image_url is null or (image_url ~* '^https://' and char_length(image_url) <= 2000)),
  reference_url text check (reference_url is null or (reference_url ~* '^https?://' and char_length(reference_url) <= 2000)),
  notes text not null default '' check (char_length(notes) <= 2000),
  is_favourite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint inspirations_has_image check (image_path is not null or image_url is not null)
);
create index inspirations_category_idx on public.inspirations (wedding_id, category, created_at desc);

-- ---------------------------------------------------------------------------
-- Vendors and payments
-- ---------------------------------------------------------------------------
create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  category public.vendor_category not null,
  budget_category_id uuid,
  business_name text not null check (char_length(trim(business_name)) between 1 and 160),
  contact_person text not null default '' check (char_length(contact_person) <= 120),
  phone text check (char_length(phone) <= 30),
  whatsapp text check (char_length(whatsapp) <= 30),
  email extensions.citext check (char_length(email) <= 254),
  instagram text check (char_length(instagram) <= 300),
  facebook text check (char_length(facebook) <= 300),
  website text check (website is null or (website ~* '^https?://' and char_length(website) <= 2000)),
  quoted_price numeric(12, 2) check (quoted_price >= 0),
  agreed_price numeric(12, 2) check (agreed_price >= 0),
  deposit_amount numeric(12, 2) check (deposit_amount >= 0),
  booking_date date,
  event_date date,
  status public.vendor_status not null default 'researching',
  notes text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint vendors_wedding_id_id_key unique (wedding_id, id),
  foreign key (wedding_id, budget_category_id) references public.budget_categories (wedding_id, id) on delete set null (budget_category_id)
);
create index vendors_category_idx on public.vendors (wedding_id, category, status);

create table public.vendor_payments (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  vendor_id uuid not null,
  label text not null default '' check (char_length(label) <= 120),
  amount numeric(12, 2) not null check (amount > 0),
  due_date date,
  paid_date date,
  status public.payment_status not null default 'unpaid',
  paid_by public.payer not null default 'shared',
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  foreign key (wedding_id, vendor_id) references public.vendors (wedding_id, id) on delete cascade
);
create index vendor_payments_due_idx on public.vendor_payments (wedding_id, due_date) where status <> 'paid';

-- ---------------------------------------------------------------------------
-- Documents (metadata; files live in the private `documents` bucket)
-- ---------------------------------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  category public.document_category not null default 'others',
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  storage_path text not null unique check (char_length(storage_path) <= 500),
  mime_type text not null check (char_length(mime_type) <= 120),
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  task_id uuid,
  vendor_id uuid,
  expense_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  -- Files must live under the wedding's own folder.
  constraint documents_path_in_wedding_folder check (storage_path like wedding_id::text || '/%'),
  foreign key (wedding_id, task_id) references public.preparation_tasks (wedding_id, id) on delete set null (task_id),
  foreign key (wedding_id, vendor_id) references public.vendors (wedding_id, id) on delete set null (vendor_id),
  foreign key (wedding_id, expense_id) references public.expenses (wedding_id, id) on delete set null (expense_id)
);
create index documents_category_idx on public.documents (wedding_id, category, created_at desc);

-- ---------------------------------------------------------------------------
-- Gift registry
-- ---------------------------------------------------------------------------
create table public.gift_items (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  image_path text check (char_length(image_path) <= 500),
  estimated_price numeric(12, 2) check (estimated_price >= 0),
  product_url text check (product_url is null or (product_url ~* '^https?://' and char_length(product_url) <= 2000)),
  quantity_desired integer not null default 1 check (quantity_desired between 1 and 1000),
  is_cash_gift boolean not null default false,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint gift_items_wedding_id_id_key unique (wedding_id, id)
);

create table public.gift_reservations (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  gift_item_id uuid not null,
  quantity integer not null default 1 check (quantity between 1 and 100),
  guest_name text not null check (char_length(trim(guest_name)) between 1 and 120),
  guest_contact text check (char_length(guest_contact) <= 254),
  message text not null default '' check (char_length(message) <= 500),
  status public.reservation_status not null default 'reserved',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (wedding_id, gift_item_id) references public.gift_items (wedding_id, id) on delete cascade
);
create index gift_reservations_item_idx on public.gift_reservations (gift_item_id) where status = 'reserved';

create trigger gift_reservations_touch_updated_at
  before update on public.gift_reservations
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Shared calendar (manual entries; events, task and payment deadlines are merged at query time)
-- ---------------------------------------------------------------------------
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 200),
  entry_date date not null,
  start_time time,
  end_time time,
  category public.calendar_category not null default 'other',
  description text not null default '' check (char_length(description) <= 2000),
  assigned_to uuid references auth.users (id) on delete set null,
  task_id uuid,
  event_id uuid,
  vendor_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  constraint calendar_events_time_order check (end_time is null or start_time is null or end_time > start_time),
  foreign key (wedding_id, task_id) references public.preparation_tasks (wedding_id, id) on delete set null (task_id),
  foreign key (wedding_id, event_id) references public.wedding_events (wedding_id, id) on delete set null (event_id),
  foreign key (wedding_id, vendor_id) references public.vendors (wedding_id, id) on delete set null (vendor_id)
);
create index calendar_events_date_idx on public.calendar_events (wedding_id, entry_date);

-- ---------------------------------------------------------------------------
-- Guestbook (moderated)
-- ---------------------------------------------------------------------------
create table public.guestbook_messages (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  author_name text not null check (char_length(trim(author_name)) between 1 and 80),
  message text not null check (char_length(trim(message)) between 1 and 1000),
  status public.guestbook_status not null default 'pending',
  moderated_by uuid references auth.users (id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index guestbook_messages_status_idx on public.guestbook_messages (wedding_id, status, created_at desc);

create trigger guestbook_messages_touch_updated_at
  before update on public.guestbook_messages
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Rate limiting for public submissions (used by public_* functions in Phase 4)
-- ---------------------------------------------------------------------------
create table public.public_rate_limits (
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  action text not null check (action in ('rsvp', 'gift', 'guestbook')),
  fingerprint text not null check (char_length(fingerprint) <= 128),
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (wedding_id, action, fingerprint, window_start)
);

-- ---------------------------------------------------------------------------
-- Audit triggers for all member-editable workspace tables
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'wedding_events', 'savings', 'savings_transactions', 'budget_categories', 'expenses',
    'guests', 'guest_rsvps', 'task_categories', 'preparation_tasks', 'inspirations',
    'vendors', 'vendor_payments', 'documents', 'gift_items', 'calendar_events'
  ]
  loop
    execute format(
      'create trigger %I before insert or update on public.%I
         for each row execute function private.set_audit_fields()',
      t || '_audit', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Savings balance maintenance
-- ---------------------------------------------------------------------------
create or replace function private.refresh_savings_balance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_ids uuid[];
begin
  if tg_table_name = 'savings' then
    new.current_amount := new.opening_balance + coalesce(
      (select sum(t.amount) from public.savings_transactions t where t.savings_id = new.id), 0
    );
    return new;
  end if;

  affected_ids := array_remove(array[
    case when tg_op <> 'INSERT' then old.savings_id end,
    case when tg_op <> 'DELETE' then new.savings_id end
  ], null);

  update public.savings s
  set current_amount = s.opening_balance + coalesce(
    (select sum(t.amount) from public.savings_transactions t where t.savings_id = s.id), 0
  )
  where s.id = any (affected_ids);

  return null;
end;
$$;

create trigger savings_balance
  before insert or update of opening_balance, current_amount on public.savings
  for each row execute function private.refresh_savings_balance();

create trigger savings_transactions_balance
  after insert or update or delete on public.savings_transactions
  for each row execute function private.refresh_savings_balance();
