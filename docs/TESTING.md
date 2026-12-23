# Testing

| Command               | What it runs                                                                    | Needs                                                                             |
| --------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `npm run verify`      | ESLint, Prettier check, TypeScript, Vitest (unit + component), production build | Node only                                                                         |
| `npm run test:db`     | All migrations + SQL tests for RLS, invitations, storage, triggers              | PostgreSQL 15+ binaries, or `TEST_DATABASE_URL` pointing at an **empty** database |
| `npm run test:e2e`    | Playwright (desktop + mobile) against the production build, with a mocked API   | `npx playwright install chromium` (or `PLAYWRIGHT_CHANNEL=chrome`)                |
| `npm run verify:full` | All of the above                                                                | All of the above                                                                  |

## Database tests

`scripts/test-db.sh` starts a throwaway Postgres, applies
`supabase/tests/shim/supabase_shim.sql` (fake `auth` and `storage` schemas and
the `anon` / `authenticated` roles), then every migration, then each
`supabase/tests/*.sql` file. Tests switch identity with
`tests.authenticate_as(uuid)` + `set role authenticated`, exactly like a
PostgREST request, so RLS is exercised for real.

Covered today (104 assertions in `010_workspace_rls.sql` and `020_planning_modules.sql`): RLS enabled on every table, no `anon` table
privileges, only whitelisted functions callable by guests, workspace creation
and defaults, cross-wedding isolation (read, insert, move, foreign keys,
assignment), audit fields, invitation creation/duplicates/rotation/token hash
privacy/preview/email mismatch/expiry/idempotent acceptance/full wedding,
notifications privacy, savings balance trigger, activity actor, storage folder
isolation. Phase 2 adds: timeline CRUD by both partners, event time order, budget
target, case-insensitive unique categories, database-derived payment status,
paid ≤ total, categories with expenses cannot be deleted, deposits and
withdrawals, balance cannot be overwritten, bulk guest import, guests cannot
be moved between weddings, and an outsider can neither read nor change any of it.

**Never** point `TEST_DATABASE_URL` at a real Supabase project.

## Browser tests with a mocked API

`e2e/workspace.spec.ts` signs in with a fake session and answers every
`/rest/v1` request from `e2e/support/mockBackend.ts` (synthetic data only). It
checks the signed-in pages render, navigation works on desktop and mobile, the
guest filters and CSV export work, a form sends exactly one write, and that no
page scrolls sideways. Overflow is measured against `clientWidth`, because
mobile browsers silently widen `innerWidth` (zooming the page out) when
content is too wide.

## Full-stack end-to-end tests (planned)

Journeys that need a real auth server (register, confirm email, accept
invitation, two users editing together) will run against `npx supabase start`
in CI in Phase 6, using Mailpit to read confirmation emails. Until then these
flows are covered by the database tests (security rules) and component tests
(forms and states).
