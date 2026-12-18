# Phase 1 report: Foundation

_Date: 18 December 2026_

## Features implemented

- **Project setup:** Vite 8, React 19, TypeScript 6 strict (`noUncheckedIndexedAccess`), Tailwind 4 with the brand
  tokens, self-hosted Cormorant Garamond + Inter, vendor chunk splitting.
- **Design system:** Button, Input, Field, Card, Alert, Badge, SegmentedControl, Logo, loading/empty/error states;
  desktop sidebar + top bar, mobile bottom navigation, skip link, visible focus rings, no horizontal scroll.
- **Database (7 migrations):** all 26 tables from the ERD, enums, composite same-wedding foreign keys, indexes,
  audit triggers, immutable `wedding_id`, savings balance trigger, budget summary view, trigger-written activity log,
  storage buckets.
- **RLS:** enabled on every table; `anon` has zero table privileges; membership policies; column-level privileges
  for invitation tokens, notifications and gift reservations; storage folder isolation.
- **Auth:** register (with email confirmation), sign in, sign out, forgot/reset password, safe `?next=` redirects,
  query cache cleared on sign-out.
- **Workspace:** onboarding creates the wedding in one transaction with Tunang, Nikah, Majlis (dates optional),
  14 budget categories, 3 task categories and 29 editable checklist tasks. No dates or names are invented.
- **Partner invitation:** hashed 256-bit token, 7-day expiry, one pending invitation per wedding, rotate with
  "Send a new link", cancel, 5 per day rate limit, email must match on acceptance, idempotent acceptance,
  max two members, notification to the inviter. Email through an Edge Function (Resend) when enabled, otherwise a
  copy/WhatsApp share link.
- **Overview (first slice):** greeting, invite-partner prompt, real countdown cards per event computed in
  Malaysia time.
- **Settings:** edit wedding details, partner invitation panel, account.
- **Tooling:** ESLint (strict type-checked + hooks + jsx-a11y), Prettier, `npm run verify`, GitHub Actions
  (quality, database tests on Postgres 17, Playwright).

## Tests executed (all passing)

| Suite                                             | Result                      |
| ------------------------------------------------- | --------------------------- |
| ESLint (`--max-warnings 0`)                       | 0 errors, 0 warnings        |
| Prettier check                                    | clean                       |
| TypeScript                                        | 0 errors                    |
| Vitest unit + component                           | 58 tests in 13 files passed |
| Production build                                  | succeeded                   |
| Database / RLS (`npm run test:db`, PostgreSQL 16) | 69 assertions passed        |
| Playwright smoke (desktop + mobile, Chrome)       | 10 passed                   |

The UI was also checked visually at 1366 px and 390 px with a mocked backend.

## Security review

- No service role key anywhere in the frontend or the Edge Function (it uses the caller's JWT).
- Raw database errors never reach the UI (`src/lib/errors.ts`).
- Route guards are UX only; every rule is enforced in Postgres and covered by SQL tests.
- The invitation preview function is the only function guests can call. It needs the full token and returns the
  wedding name, the inviter's display name and a masked email.
- Gift images bucket is public-read by design (couple-chosen images, unguessable paths). Documented.

## Known issues and remaining technical debt

1. Full-stack Playwright journeys (register → confirm → invite → accept, two-user collaboration) are not
   automated yet. They need `supabase start` (Docker) in CI; planned for Phase 6.
2. The Edge Function has not been type-checked or run (no Deno in this environment). Its rules are the same
   database function that is tested.
3. `src/types/database.ts` is hand-written for the tables used so far; regenerate with the Supabase CLI once a
   project exists.
4. Public `public_*` functions (RSVP, registry, guestbook) and rate limiting logic arrive in Phase 4; the tables
   and locks are ready.
5. Leaving a wedding or transferring ownership is not implemented.
6. PWA is Phase 6.

## Next: Phase 2

Dashboard finance/tasks/guest summaries, timeline CRUD, budget & savings with charts, guest management with CSV.
