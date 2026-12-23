-- Explicit table privileges for the API roles.
--
-- Newer Supabase projects no longer grant table privileges to `authenticated`
-- by default, so every table the app uses must be granted here. Privileges
-- only decide WHICH operations a role may attempt; Row Level Security still
-- decides WHICH ROWS. `anon` (guests) intentionally receives nothing.
-- New tables in later migrations must add their own grants.

grant usage on schema public to authenticated, service_role;

-- Backend jobs and Edge Functions that legitimately need full access.
grant all on all tables in schema public to service_role;

-- Workspace tables: full CRUD, rows limited by membership policies.
grant select, insert, update, delete on
  public.wedding_events,
  public.savings,
  public.savings_transactions,
  public.budget_categories,
  public.expenses,
  public.guests,
  public.guest_rsvp_events,
  public.task_categories,
  public.preparation_tasks,
  public.inspirations,
  public.vendors,
  public.vendor_payments,
  public.documents,
  public.gift_items,
  public.calendar_events,
  public.notification_preferences
to authenticated;

grant select on public.budget_category_summary to authenticated;

-- Workspace core: created through functions, readable (and partly editable) by members.
grant select, update on public.weddings to authenticated;
grant select on public.wedding_members to authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated;
-- wedding_invitations: column-level select (without token_hash) is granted in 20261218000500.

-- Guest submissions: inserted only through public functions; members read and moderate.
grant select, update, delete on public.guest_rsvps to authenticated;
grant select, update, delete on public.guestbook_messages to authenticated;
grant select, delete on public.gift_reservations to authenticated;
-- gift_reservations: update (status) only, granted in 20261218000500.

-- Collaboration: activity is trigger-written; notifications are read and dismissed by their owner.
grant select on public.activities to authenticated;
grant select, delete on public.notifications to authenticated;
-- notifications: update (read_at) only, granted in 20261218000500.
