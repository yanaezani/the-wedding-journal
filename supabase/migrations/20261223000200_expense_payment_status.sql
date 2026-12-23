-- Phase 2: expenses.payment_status is derived from amount and amount_paid in the
-- database, so it can never disagree with the figures whichever client writes them.

create or replace function private.derive_expense_payment_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.payment_status := case
    when new.amount_paid <= 0 then 'unpaid'
    when new.amount_paid >= new.amount then 'paid'
    else 'partially_paid'
  end::public.payment_status;
  return new;
end;
$$;

create trigger expenses_payment_status
  before insert or update of amount, amount_paid, payment_status on public.expenses
  for each row execute function private.derive_expense_payment_status();

-- Correct any rows written before this trigger existed.
update public.expenses
set payment_status = case
  when amount_paid <= 0 then 'unpaid'
  when amount_paid >= amount then 'paid'
  else 'partially_paid'
end::public.payment_status;
