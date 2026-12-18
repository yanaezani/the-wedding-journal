-- Tiny assertion helpers for database tests. Runs as superuser before the tests.

create schema if not exists tests;
grant usage on schema tests to anon, authenticated;

create table tests.results (id serial primary key, description text not null);
grant insert on tests.results to anon, authenticated;
grant usage on sequence tests.results_id_seq to anon, authenticated;

create or replace function tests.pass(description text)
returns void
language plpgsql
as $$
begin
  insert into tests.results (description) values (description);
  raise notice 'ok - %', description;
end;
$$;

create or replace function tests.ok(condition boolean, description text)
returns void
language plpgsql
as $$
begin
  if condition is distinct from true then
    raise exception 'not ok - %', description;
  end if;
  perform tests.pass(description);
end;
$$;

create or replace function tests.is(actual anyelement, expected anyelement, description text)
returns void
language plpgsql
as $$
begin
  if actual is distinct from expected then
    raise exception 'not ok - % (expected %, got %)', description, expected, actual;
  end if;
  perform tests.pass(description);
end;
$$;

-- Asserts that a statement fails and that its error message contains `expected_fragment`.
create or replace function tests.throws(statement text, expected_fragment text, description text)
returns void
language plpgsql
as $$
begin
  begin
    execute statement;
  exception when others then
    if position(lower(expected_fragment) in lower(sqlerrm)) = 0 then
      raise exception 'not ok - % (expected error containing "%", got "%")', description, expected_fragment, sqlerrm;
    end if;
    perform tests.pass(description);
    return;
  end;
  raise exception 'not ok - % (statement succeeded but should have failed)', description;
end;
$$;

-- Asserts that a query returns `expected` rows for the current role.
create or replace function tests.row_count(query text, expected bigint, description text)
returns void
language plpgsql
as $$
declare
  actual bigint;
begin
  execute format('select count(*) from (%s) q', query) into actual;
  perform tests.is(actual, expected, description);
end;
$$;

-- Switch the simulated JWT. Pass null to act as an anonymous guest.
create or replace function tests.authenticate_as(user_id uuid)
returns void
language sql
as $$
  select set_config(
    'request.jwt.claims',
    case when user_id is null then '' else json_build_object('sub', user_id, 'role', 'authenticated')::text end,
    false
  );
$$;

grant execute on all functions in schema tests to anon, authenticated;
