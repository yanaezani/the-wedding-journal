-- Phase 2: timeline, budget, savings and guests, exercised the way the app does.
-- Self-contained: creates its own couple (E bride, F groom) and an outsider (G).
-- All data below is synthetic test data.

\set p2_bride '''00000000-0000-4000-a000-00000000000e'''
\set p2_groom '''00000000-0000-4000-a000-00000000000f'''
\set p2_outsider '''00000000-0000-4000-a000-000000000010'''

reset role;
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (:p2_bride, 'p2-bride@example.test', now(), '{"display_name": "P2 Bride"}'),
  (:p2_groom, 'p2-groom@example.test', now(), '{"display_name": "P2 Groom"}'),
  (:p2_outsider, 'p2-outsider@example.test', now(), '{}');

select tests.authenticate_as(:p2_outsider);
set role authenticated;
select public.create_wedding('P2 Other', 'bride', 'P2 Outsider') as p2_other_wedding \gset

select tests.authenticate_as(:p2_bride);
select public.create_wedding('P2 Wedding', 'bride', 'P2 Bride') as p2_wedding \gset
select token as p2_token from public.create_partner_invitation('p2-groom@example.test') \gset
select tests.authenticate_as(:p2_groom);
select public.accept_partner_invitation(:'p2_token');

-- ---------------------------------------------------------------------------
-- Timeline
-- ---------------------------------------------------------------------------
select tests.authenticate_as(:p2_bride);
insert into public.wedding_events (wedding_id, name, category, event_date, start_time, end_time, is_public)
values (:'p2_wedding', 'Akad rehearsal', 'other', '2099-01-01', '10:00', '11:00', false);
select tests.row_count('select 1 from public.wedding_events', 4, 'members can add events to the timeline');
select tests.throws(
  $$update public.wedding_events set start_time = '12:00', end_time = '11:00' where name = 'Akad rehearsal'$$,
  'wedding_events_time_order',
  'events cannot end before they start'
);
select tests.authenticate_as(:p2_groom);
update public.wedding_events set is_public = true, venue = 'Test Hall' where name = 'Akad rehearsal';
select tests.is(
  (select venue from public.wedding_events where name = 'Akad rehearsal'),
  'Test Hall',
  'the partner can edit an event the other created'
);
delete from public.wedding_events where name = 'Akad rehearsal';
select tests.row_count('select 1 from public.wedding_events', 3, 'members can delete events');

-- ---------------------------------------------------------------------------
-- Budget target, categories and expenses
-- ---------------------------------------------------------------------------
update public.weddings set budget_target = 45000 where id = :'p2_wedding';
select tests.is((select budget_target from public.weddings where id = :'p2_wedding'), 45000.00::numeric(12, 2), 'members can set the overall budget');
select tests.throws(
  format($$update public.weddings set budget_target = -1 where id = %L$$, :'p2_wedding'),
  'check constraint',
  'the overall budget cannot be negative'
);

insert into public.budget_categories (wedding_id, name, estimated_amount) values (:'p2_wedding', 'Photo booth', 1200);
select tests.throws(
  format($$insert into public.budget_categories (wedding_id, name) values (%L, 'PHOTO BOOTH')$$, :'p2_wedding'),
  'duplicate key',
  'category names are unique per wedding, ignoring case'
);
select id as p2_category from public.budget_categories where name = 'Photo booth' \gset

insert into public.expenses (wedding_id, category_id, description, amount, amount_paid, paid_by, payment_status)
values (:'p2_wedding', :'p2_category', 'Booth deposit', 1000, 300, 'groom', 'paid');
select tests.is(
  (select payment_status::text from public.expenses where description = 'Booth deposit'),
  'partially_paid',
  'payment status is derived by the database, not trusted from the client'
);
update public.expenses set amount_paid = 1000 where description = 'Booth deposit';
select tests.is((select payment_status::text from public.expenses where description = 'Booth deposit'), 'paid', 'paying in full marks the expense paid');
update public.expenses set amount_paid = 0 where description = 'Booth deposit';
select tests.is((select payment_status::text from public.expenses where description = 'Booth deposit'), 'unpaid', 'clearing the paid amount marks it unpaid');
select tests.throws(
  $$update public.expenses set amount_paid = 5000 where description = 'Booth deposit'$$,
  'expenses_paid_not_more_than_amount',
  'paid amount cannot exceed the total'
);
select tests.throws(
  format($$delete from public.budget_categories where id = %L$$, :'p2_category'),
  'foreign key',
  'a category with expenses cannot be deleted'
);
select tests.is(
  (select actual_amount from public.budget_category_summary where category_id = :'p2_category'),
  1000.00::numeric(12, 2),
  'the category summary view totals expenses'
);

-- ---------------------------------------------------------------------------
-- Savings: per-partner rows, deposits and withdrawals
-- ---------------------------------------------------------------------------
select tests.row_count('select 1 from public.savings', 2, 'each partner has a savings row');
select id as p2_groom_savings from public.savings where user_id = :p2_groom \gset
update public.savings set opening_balance = 1000, monthly_contribution = 500, target_amount = 20000 where id = :'p2_groom_savings';
insert into public.savings_transactions (wedding_id, savings_id, amount, transaction_date) values
  (:'p2_wedding', :'p2_groom_savings', 500, '2099-01-31'),
  (:'p2_wedding', :'p2_groom_savings', -200, '2099-02-10');
select tests.is((select current_amount from public.savings where id = :'p2_groom_savings'), 1300.00::numeric(12, 2), 'balance = opening + deposits - withdrawals');
update public.savings set current_amount = 999999 where id = :'p2_groom_savings';
select tests.is((select current_amount from public.savings where id = :'p2_groom_savings'), 1300.00::numeric(12, 2), 'the balance cannot be overwritten directly');
select tests.throws(
  format($$insert into public.savings_transactions (wedding_id, savings_id, amount) values (%L, %L, 0)$$, :'p2_wedding', :'p2_groom_savings'),
  'check constraint',
  'zero-amount savings entries are rejected'
);

-- ---------------------------------------------------------------------------
-- Guests, including a bulk import
-- ---------------------------------------------------------------------------
insert into public.guests (wedding_id, full_name, side, category, companions, rsvp_status)
select :'p2_wedding', 'Imported Guest ' || n, case when n % 2 = 0 then 'bride' else 'groom' end::public.wedding_side, 'friends', n % 3, 'pending'
from generate_series(1, 250) as n;
select tests.row_count('select 1 from public.guests', 250, 'members can import guests in bulk');
select tests.throws(
  format($$insert into public.guests (wedding_id, full_name, side, companions) values (%L, 'Too many', 'bride', -1)$$, :'p2_wedding'),
  'check constraint',
  'companion count cannot be negative'
);
select tests.throws(
  format($$update public.guests set wedding_id = %L where full_name = 'Imported Guest 1'$$, :'p2_other_wedding'),
  'wedding_id',
  'guests cannot be moved to another wedding'
);

-- ---------------------------------------------------------------------------
-- Isolation: the outsider sees and changes nothing of this couple's plans
-- ---------------------------------------------------------------------------
select tests.authenticate_as(:p2_outsider);
select tests.row_count(format('select 1 from public.guests where wedding_id = %L', :'p2_wedding'), 0, 'outsider cannot read the guest list');
select tests.row_count(format('select 1 from public.expenses where wedding_id = %L', :'p2_wedding'), 0, 'outsider cannot read expenses');
select tests.row_count(format('select 1 from public.savings where wedding_id = %L', :'p2_wedding'), 0, 'outsider cannot read savings');
select tests.row_count(format('select 1 from public.budget_category_summary where wedding_id = %L', :'p2_wedding'), 0, 'outsider cannot read the budget summary');
select tests.row_count(format('select 1 from public.activities where wedding_id = %L', :'p2_wedding'), 0, 'outsider cannot read activity');
select tests.throws(
  format($$insert into public.guests (wedding_id, full_name, side) values (%L, 'Gatecrasher', 'groom')$$, :'p2_wedding'),
  'row-level security',
  'outsider cannot add guests to another wedding'
);
update public.guests set full_name = 'Hacked' where wedding_id = :'p2_wedding';
update public.weddings set budget_target = 1 where id = :'p2_wedding';
delete from public.expenses where wedding_id = :'p2_wedding';

select tests.authenticate_as(:p2_bride);
select tests.row_count($$select 1 from public.guests where full_name = 'Hacked'$$, 0, 'outsider updates affect no rows');
select tests.is((select budget_target from public.weddings where id = :'p2_wedding'), 45000.00::numeric(12, 2), 'outsider cannot change the budget');
select tests.row_count('select 1 from public.expenses', 1, 'outsider deletes affect no rows');
select tests.ok(
  (select count(*) from public.activities where entity_type = 'guests') >= 250,
  'guest changes appear in the shared activity feed'
);
reset role;
