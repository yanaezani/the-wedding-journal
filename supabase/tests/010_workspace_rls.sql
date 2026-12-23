-- Workspace, invitation and RLS tests.
-- Users: bride (A), groom (B), outsider with their own wedding (C), stranger with no wedding (D).
-- All data below is synthetic test data.

\set bride '''00000000-0000-4000-a000-00000000000a'''
\set groom '''00000000-0000-4000-a000-00000000000b'''
\set outsider '''00000000-0000-4000-a000-00000000000c'''
\set stranger '''00000000-0000-4000-a000-00000000000d'''

reset role;
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (:bride, 'bride@example.test', now(), '{"display_name": "Test Bride"}'),
  (:groom, 'groom@example.test', now(), '{"display_name": "Test Groom"}'),
  (:outsider, 'outsider@example.test', now(), '{}'),
  (:stranger, 'stranger@example.test', now(), '{}');

select tests.is((select count(*) from public.profiles), 4::bigint, 'sign-up trigger creates a profile per user');

-- ---------------------------------------------------------------------------
-- Structural guarantees
-- ---------------------------------------------------------------------------
select tests.is(
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0::bigint,
  'every public table has RLS enabled'
);

select tests.is(
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'v')
     and (has_table_privilege('anon', c.oid, 'select')
       or has_table_privilege('anon', c.oid, 'insert')
       or has_table_privilege('anon', c.oid, 'update')
       or has_table_privilege('anon', c.oid, 'delete'))),
  0::bigint,
  'anon has no privileges on any public table or view'
);

select tests.is(
  (select array_agg(p.proname::text order by p.proname)
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')),
  array['get_partner_invitation_preview'],
  'anon can execute only the invitation preview function'
);

-- ---------------------------------------------------------------------------
-- Workspace creation
-- ---------------------------------------------------------------------------
select tests.authenticate_as(:bride);
set role authenticated;

select public.create_wedding('Our Wedding', 'bride', 'Test Bride', 'Bride', 'Groom', null, '2099-01-02', null) as bride_wedding \gset

select tests.row_count('select 1 from public.weddings', 1, 'bride sees her wedding');
select tests.row_count('select 1 from public.wedding_events', 3, 'default events Tunang, Nikah, Majlis are created');
select tests.is(
  (select event_date from public.wedding_events where category = 'nikah'),
  '2099-01-02'::date,
  'optional event date is stored'
);
select tests.row_count('select 1 from public.budget_categories', 14, 'default budget categories are created');
select tests.row_count('select 1 from public.task_categories', 3, 'default task categories are created');
select tests.row_count('select 1 from public.preparation_tasks', 29, 'default preparation tasks are created');
select tests.row_count('select 1 from public.savings', 1, 'a savings row is created for the bride');
select tests.row_count('select 1 from public.activities', 1, 'seeding produces a single activity entry');
select tests.throws(
  $$select public.create_wedding('Second', 'bride', '')$$,
  'already_in_wedding',
  'a user cannot create a second wedding'
);

-- Outsider creates an unrelated wedding.
select tests.authenticate_as(:outsider);
select public.create_wedding('Another Wedding', 'groom', 'Outsider') as other_wedding \gset
select (select id from public.budget_categories limit 1) as other_category \gset

-- Stranger has no wedding and sees nothing.
select tests.authenticate_as(:stranger);
select tests.row_count('select 1 from public.weddings', 0, 'stranger sees no weddings');
select tests.row_count('select 1 from public.wedding_events', 0, 'stranger sees no events');
select tests.row_count('select 1 from public.activities', 0, 'stranger sees no activities');

-- ---------------------------------------------------------------------------
-- Workspace isolation
-- ---------------------------------------------------------------------------
select tests.authenticate_as(:bride);
select tests.row_count('select 1 from public.wedding_events', 3, 'bride sees only her own events');
select tests.row_count('select 1 from public.budget_category_summary', 14, 'budget summary view respects RLS');

select tests.throws(
  format($$insert into public.wedding_events (wedding_id, name) values (%L, 'Sneaky')$$, :'other_wedding'),
  'row-level security',
  'bride cannot insert into another wedding'
);

select tests.throws(
  format($$update public.wedding_events set wedding_id = %L where category = 'tunang'$$, :'other_wedding'),
  'wedding_id cannot be changed',
  'rows cannot be moved to another wedding'
);

select tests.throws(
  format(
    $$insert into public.expenses (wedding_id, category_id, description, amount) values (%L, %L, 'x', 1)$$,
    :'bride_wedding', :'other_category'
  ),
  'foreign key',
  'expense cannot reference another wedding''s budget category'
);

select tests.throws(
  format(
    $$insert into public.preparation_tasks (wedding_id, title, assigned_to) values (%L, 'x', %L)$$,
    :'bride_wedding', :outsider
  ),
  'row-level security',
  'tasks cannot be assigned to non-members'
);

insert into public.wedding_events (wedding_id, name, created_by) values (:'bride_wedding', 'Bertandang', :outsider);
select tests.is(
  (select created_by from public.wedding_events where name = 'Bertandang'),
  :bride::uuid,
  'created_by is set from the session, not the client'
);

select tests.throws($$insert into public.activities (wedding_id, action, entity_type, summary)
  select id, 'created', 'x', 'fake' from public.weddings$$, 'permission denied', 'members cannot write activities directly');
select tests.throws($$insert into public.guest_rsvps (wedding_id, guest_name, attending, dedupe_key)
  select id, 'x', true, 'x' from public.weddings$$, 'permission denied', 'members cannot insert RSVPs directly');
select tests.throws($$delete from public.weddings$$, 'permission denied', 'members cannot delete the wedding directly');

-- ---------------------------------------------------------------------------
-- Partner invitation
-- ---------------------------------------------------------------------------
select tests.throws($$select * from public.create_partner_invitation('not-an-email')$$, 'invalid_email', 'invalid email is rejected');
select tests.throws($$select * from public.create_partner_invitation('BRIDE@example.test')$$, 'cannot_invite_self', 'cannot invite yourself');

select token as invite_token, invitation_id as invite_id
from public.create_partner_invitation('Groom@Example.test') \gset

select tests.throws(
  $$select * from public.create_partner_invitation('groom@example.test')$$,
  'invitation_already_pending',
  'duplicate pending invitation is rejected'
);
select tests.throws(
  $$select token_hash from public.wedding_invitations$$,
  'permission denied',
  'token hash is not readable by members'
);
select tests.is(
  (select role::text from public.wedding_invitations where id = :'invite_id'),
  'groom',
  'invitation assigns the opposite role'
);

-- Replacing rotates the token and revokes the old one.
select token as invite_token, invitation_id as invite_id
from public.create_partner_invitation('groom@example.test', true) \gset
select tests.row_count($$select 1 from public.wedding_invitations where status = 'revoked'$$, 1, 'replacing revokes the previous invitation');

-- Guest (anon) can preview with the token but cannot read tables.
reset role;
select tests.authenticate_as(null);
set role anon;
select tests.is(
  (select wedding_name from public.get_partner_invitation_preview(:'invite_token')),
  'Our Wedding',
  'invitation preview works with a valid token'
);
select tests.is(
  (select invited_email_hint from public.get_partner_invitation_preview(:'invite_token')),
  'g***@example.test',
  'preview masks the invited email'
);
select tests.row_count($$select 1 from public.get_partner_invitation_preview('wrong-token-wrong-token-wrong')$$, 0, 'preview with wrong token returns nothing');
select tests.throws($$select 1 from public.weddings$$, 'permission denied', 'anon cannot read weddings');
select tests.throws($$select 1 from public.expenses$$, 'permission denied', 'anon cannot read expenses');
select tests.throws($$select 1 from public.guests$$, 'permission denied', 'anon cannot read guest lists');
select tests.throws($$select 1 from public.documents$$, 'permission denied', 'anon cannot read documents');
select tests.throws($$select 1 from public.activities$$, 'permission denied', 'anon cannot read activity log');
select tests.throws($$select 1 from public.notifications$$, 'permission denied', 'anon cannot read notifications');
select tests.throws($$select public.accept_partner_invitation('x')$$, 'permission denied', 'anon cannot accept invitations');
select tests.throws($$select public.create_wedding('x', 'bride', '')$$, 'permission denied', 'anon cannot create weddings');
reset role;

set role authenticated;
select tests.authenticate_as(:stranger);
select tests.throws(format('select public.accept_partner_invitation(%L)', :'invite_token'), 'invitation_email_mismatch', 'a different account cannot use the invitation');
select tests.throws($$select public.accept_partner_invitation('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')$$, 'invitation_invalid', 'unknown token is rejected');

select tests.authenticate_as(:groom);
select tests.row_count('select 1 from public.weddings', 0, 'groom sees nothing before accepting');
select tests.is(public.accept_partner_invitation(:'invite_token'), :'bride_wedding'::uuid, 'groom accepts the invitation');
select tests.is(public.accept_partner_invitation(:'invite_token'), :'bride_wedding'::uuid, 'accepting twice is idempotent');
select tests.row_count('select 1 from public.wedding_events', 4, 'groom sees shared events');
select tests.row_count('select 1 from public.wedding_members', 2, 'groom sees both members');
select tests.row_count('select 1 from public.profiles', 2, 'groom sees his own and the bride''s profile only');
select tests.row_count('select 1 from public.savings', 2, 'both savings rows are visible to both partners');

select tests.throws($$select * from public.create_partner_invitation('third@example.test')$$, 'wedding_full', 'a full wedding cannot invite more people');

-- Groom adds an expense; bride sees it with groom as actor in the activity log.
insert into public.expenses (wedding_id, category_id, description, amount, amount_paid)
select :'bride_wedding', id, 'Pelamin deposit', 1500, 500 from public.budget_categories where name = 'Pelamin';

select tests.authenticate_as(:bride);
select tests.row_count('select 1 from public.expenses', 1, 'bride sees the groom''s expense');
select tests.is(
  (select actor_id from public.activities where entity_type = 'expenses' order by created_at desc limit 1),
  :groom::uuid,
  'activity records the groom as actor'
);
select tests.is(
  (select outstanding_amount from public.budget_category_summary where name = 'Pelamin'),
  1000.00::numeric(12, 2),
  'budget summary computes outstanding amount'
);

-- Notifications are private to the recipient and only read_at can change.
select tests.row_count('select 1 from public.notifications', 1, 'bride is notified that her partner joined');
update public.notifications set read_at = now();
select tests.ok((select read_at is not null from public.notifications limit 1), 'bride can mark a notification as read');
select tests.throws($$update public.notifications set title = 'changed'$$, 'permission denied', 'notification content cannot be edited');
select tests.authenticate_as(:groom);
select tests.row_count('select 1 from public.notifications', 0, 'groom cannot see the bride''s notifications');

-- Savings balance is maintained from transactions.
insert into public.savings_transactions (wedding_id, savings_id, amount)
select wedding_id, id, 250 from public.savings where user_id = :groom;
insert into public.savings_transactions (wedding_id, savings_id, amount)
select wedding_id, id, 100 from public.savings where user_id = :groom;
select tests.is((select current_amount from public.savings where user_id = :groom), 350.00::numeric(12, 2), 'savings balance follows transactions');
delete from public.savings_transactions where amount = 100;
select tests.is((select current_amount from public.savings where user_id = :groom), 250.00::numeric(12, 2), 'deleting a transaction updates the balance');

-- ---------------------------------------------------------------------------
-- Expired and cross-wedding invitations
-- ---------------------------------------------------------------------------
select tests.authenticate_as(:outsider);
select token as expired_token from public.create_partner_invitation('stranger@example.test') \gset
reset role;
update public.wedding_invitations set expires_at = now() - interval '1 minute' where wedding_id = :'other_wedding';
set role authenticated;
select tests.authenticate_as(:stranger);
select tests.throws(format('select public.accept_partner_invitation(%L)', :'expired_token'), 'invitation_expired', 'expired invitations are rejected');
select tests.authenticate_as(:outsider);
select tests.row_count('select 1 from public.wedding_invitations', 1, 'outsider sees only their own invitations');

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
select tests.authenticate_as(:bride);
insert into storage.objects (bucket_id, name) values ('documents', :'bride_wedding' || '/cert.pdf');
select tests.throws(
  format($$insert into storage.objects (bucket_id, name) values ('documents', %L)$$, :'other_wedding' || '/x.pdf'),
  'row-level security',
  'bride cannot upload into another wedding''s folder'
);
select tests.throws(
  $$insert into storage.objects (bucket_id, name) values ('documents', 'not-a-uuid/x.pdf')$$,
  'row-level security',
  'uploads outside a wedding folder are rejected'
);
select tests.authenticate_as(:groom);
select tests.row_count($$select 1 from storage.objects where bucket_id = 'documents'$$, 1, 'groom can read shared documents');
select tests.authenticate_as(:outsider);
select tests.row_count($$select 1 from storage.objects$$, 0, 'outsider cannot see the couple''s files');
reset role;
select tests.authenticate_as(null);
set role anon;
select tests.row_count($$select 1 from storage.objects$$, 0, 'anon cannot see private files');
reset role;

-- ---------------------------------------------------------------------------
-- Privilege guard: signed-in users must not be able to write trigger/function-only data.
-- ---------------------------------------------------------------------------
select tests.ok(not has_table_privilege('authenticated', 'public.activities', 'insert'), 'authenticated cannot insert activities');
select tests.ok(not has_table_privilege('authenticated', 'public.wedding_members', 'insert'), 'authenticated cannot insert members');
select tests.ok(not has_table_privilege('authenticated', 'public.public_rate_limits', 'select'), 'authenticated cannot read rate limits');
select tests.ok(not has_column_privilege('authenticated', 'public.wedding_invitations', 'token_hash', 'select'), 'authenticated cannot read token hashes');
select tests.ok(not has_column_privilege('authenticated', 'public.gift_reservations', 'quantity', 'update'), 'authenticated cannot change reservation quantity');
