# The Wedding Journal

_A little space for our forever._

A private wedding planning and collaboration platform for a couple, from Tunang
to Nikah to Majlis, with a separate public portal for guests.

**Status:** Phase 2 (Core management: dashboard, timeline, budget & savings, guests) complete. See the
[Phase 1 report](docs/PHASE-1-REPORT.md) and [Phase 2 report](docs/PHASE-2-REPORT.md).

## Stack

React 19 · Vite · TypeScript (strict) · Tailwind CSS 4 · React Router · TanStack Query ·
React Hook Form + Zod · Lucide · Supabase (Postgres, Auth, Storage, RLS, Edge Functions) ·
Vitest + Testing Library · Playwright.

## Getting started

```bash
npm install
cp .env.example .env.local        # fill in Supabase URL and anon key
npx supabase start                # local Supabase (needs Docker); prints URL + anon key
npx supabase db reset             # applies supabase/migrations
npm run dev                       # http://localhost:5173
```

Local auth emails (sign-up confirmation) appear in Mailpit at the URL printed by
`supabase start`.

## Scripts

| Script                              | Purpose                                                    |
| ----------------------------------- | ---------------------------------------------------------- |
| `npm run dev` / `build` / `preview` | Develop, build, preview the production build               |
| `npm run lint` / `lint:fix`         | ESLint (strict type-checked, React hooks, a11y)            |
| `npm run format` / `format:check`   | Prettier                                                   |
| `npm run typecheck`                 | TypeScript project build without emit                      |
| `npm run test`                      | Unit and component tests (Vitest)                          |
| `npm run test:db`                   | Migrations + RLS/security tests against PostgreSQL         |
| `npm run test:e2e`                  | Playwright smoke tests                                     |
| `npm run verify`                    | lint + format + types + tests + build (fails on any error) |
| `npm run verify:full`               | verify + database tests + e2e                              |

## Documentation

- [Architecture, ERD, RLS strategy, roadmap, risks](docs/ARCHITECTURE.md)
- [Deployment and free-tier limits](docs/DEPLOYMENT.md)
- [Testing](docs/TESTING.md)

## Security model in one paragraph

Every private row carries a `wedding_id`, and Row Level Security only lets
members of that wedding read or write it. Guests (the `anon` role) have no
table access at all; the public portal will use a small set of validated
database functions that return only what the couple published. Invitation
tokens are stored as hashes and only work for the invited email address.
Route guards in React are for convenience only; the database enforces
everything.

## Project structure

See [ARCHITECTURE.md §5](docs/ARCHITECTURE.md#5-folder-structure).
