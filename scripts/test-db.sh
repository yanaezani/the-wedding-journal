#!/usr/bin/env bash
# Runs all Supabase migrations plus the SQL tests in supabase/tests against a
# throwaway PostgreSQL database.
#
#   npm run test:db                       # starts a temporary local cluster
#   TEST_DATABASE_URL=postgres://... npm run test:db   # uses an existing EMPTY database (CI)
#
# Never point TEST_DATABASE_URL at a real Supabase project: the shim creates
# fake auth/storage schemas.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MIGRATIONS_DIR="$ROOT_DIR/supabase/migrations"
TESTS_DIR="$ROOT_DIR/supabase/tests"
PSQL_FLAGS=(-v ON_ERROR_STOP=1 -q -X)

cleanup() {
  if [[ -n "${TMP_CLUSTER:-}" ]]; then
    run_as_pg "$PG_BIN/pg_ctl" -D "$TMP_CLUSTER/data" -m immediate stop >/dev/null 2>&1 || true
    rm -rf "$TMP_CLUSTER"
  fi
}
trap cleanup EXIT

run_as_pg() {
  if [[ "$(id -u)" == "0" ]]; then
    runuser -u postgres -- "$@"
  else
    "$@"
  fi
}

if [[ -z "${TEST_DATABASE_URL:-}" ]]; then
  PG_BIN="$(pg_config --bindir 2>/dev/null || true)"
  if [[ ! -x "$PG_BIN/initdb" ]]; then
    PG_BIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)"
  fi
  if [[ ! -x "$PG_BIN/initdb" ]]; then
    echo "PostgreSQL server binaries not found. Install PostgreSQL 15+ or set TEST_DATABASE_URL." >&2
    exit 1
  fi

  TMP_CLUSTER="$(mktemp -d)"
  chmod 777 "$TMP_CLUSTER"
  PORT="${TEST_DB_PORT:-54329}"
  run_as_pg "$PG_BIN/initdb" -D "$TMP_CLUSTER/data" -U postgres --auth=trust >/dev/null
  run_as_pg "$PG_BIN/pg_ctl" -D "$TMP_CLUSTER/data" -o "-p $PORT -k $TMP_CLUSTER -c listen_addresses=''" -l "$TMP_CLUSTER/log" -w start >/dev/null
  TEST_DATABASE_URL="postgresql://postgres@/postgres?host=$TMP_CLUSTER&port=$PORT"
fi

echo "› Applying Supabase shim"
psql "$TEST_DATABASE_URL" "${PSQL_FLAGS[@]}" -f "$TESTS_DIR/shim/supabase_shim.sql"

for migration in "$MIGRATIONS_DIR"/*.sql; do
  echo "› Migration $(basename "$migration")"
  psql "$TEST_DATABASE_URL" "${PSQL_FLAGS[@]}" -f "$migration"
done

echo "› Running database tests"
for test_file in "$TESTS_DIR"/*.sql; do
  echo "  $(basename "$test_file")"
  status=0
  output="$(psql "$TEST_DATABASE_URL" "${PSQL_FLAGS[@]}" -f "$test_file" 2>&1)" || status=$?
  sed -n 's/^.*NOTICE:  /    /p' <<<"$output"
  if [[ "$status" != "0" ]]; then
    echo "✗ Database tests failed in $(basename "$test_file"):" >&2
    grep -E 'ERROR' <<<"$output" | head -5 >&2
    exit 1
  fi
done

PASSED="$(psql "$TEST_DATABASE_URL" -X -A -t -c 'select count(*) from tests.results')"
echo "✓ $PASSED database assertions passed"
