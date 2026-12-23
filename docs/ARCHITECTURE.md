# The Wedding Journal: Architecture

_A little space for our forever._

This document covers the eight design deliverables requested before Phase 1:
architecture proposal, ERD, relationship explanation, RLS strategy, folder
structure, deployment architecture, roadmap and technical risks. Decisions are
written as **Decision / Why** so the next developer can see the reasoning.

---

## 1. Architecture proposal

### 1.1 Shape of the system

```
┌──────────────────────────── Browser (React SPA + PWA) ────────────────────────────┐
│                                                                                    │
│  /app/*  Private dashboard           /invite/:code  Public portal                  │
│  (bride + groom, authenticated)      (guests, no account)                          │
│        │                                     │                                     │
│  services/*  (data access layer, typed supabase-js calls, no SQL in components)    │
└────────┼─────────────────────────────────────┼─────────────────────────────────────┘
         │ JWT (authenticated role)            │ anon key only
         ▼                                     ▼
┌──────────────────────────────── Supabase ─────────────────────────────────────────┐
│  PostgREST ── tables (RLS: members only)    RPC ── public_* SECURITY DEFINER fns    │
│  Auth (email + password, email confirm)     (published fields only, validated,     │
│  Storage (private buckets + signed URLs)     rate limited, row-locked)             │
│  Edge Functions: send-partner-invitation, send-reminders (cron)                    │
│  Realtime: postgres_changes on workspace tables (RLS-filtered)                     │
│  Triggers: audit fields, activity log, savings totals, notifications               │
└────────────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Key decisions

| #   | Decision                                                                                                                                                                                                                        | Why                                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **One workspace = one `weddings` row.** Every private table carries `wedding_id`.                                                                                                                                               | Single, uniform RLS rule (`is_wedding_member(wedding_id)`) across all tables; impossible to forget scoping.                                                                                           |
| D2  | **A user belongs to at most one wedding** (unique `wedding_members.user_id`), max two members per wedding.                                                                                                                      | Matches the real use case (a couple) and removes a whole class of "which workspace am I in?" bugs. Can be relaxed later.                                                                              |
| D3  | **Guests never touch tables.** The `anon` role has no table grants. Public reads and writes go through `public_*` `SECURITY DEFINER` functions that return only published columns.                                              | Column-level leakage through PostgREST is the most common Supabase privacy bug. Functions give an explicit allow-list and a place for validation, rate limiting and row locks (gift race conditions). |
| D4  | **Workspace creation and partner invitation are RPCs**, not client inserts.                                                                                                                                                     | They are multi-row transactions with security rules (one wedding per user, token hashing, email match on acceptance).                                                                                 |
| D5  | **Invitation tokens:** 32 random bytes, base64url, shown once; only the SHA-256 hash is stored, and the hash column is not readable by any API role. Acceptance requires the signed-in user's email to match the invited email. | A leaked database row or a forwarded link is not enough to join someone's wedding.                                                                                                                    |
| D6  | **Email via Edge Function with a pluggable provider** (Resend by default, optional). If no provider is configured the bride gets a copyable link to share over WhatsApp.                                                        | Supabase's built-in SMTP only delivers to project team addresses and is heavily rate limited; the app must still work without paid email.                                                             |
| D7  | **Activity log and audit fields are written by database triggers**, never by the frontend.                                                                                                                                      | Reliable, cannot be spoofed, works for every client including SQL editor changes.                                                                                                                     |
| D8  | **Composite foreign keys `(wedding_id, x_id)`** for all intra-workspace references.                                                                                                                                             | The database itself guarantees an expense cannot point at another wedding's budget category, even if RLS is misconfigured.                                                                            |
| D9  | **Server state in TanStack Query, UI state local.** No global store. Auth and current wedding exposed through two small contexts.                                                                                               | Fewer moving parts; caching and invalidation handled in one place.                                                                                                                                    |
| D10 | **Money stored as `numeric(12,2)` in MYR**, formatted with `Intl.NumberFormat('ms-MY', { currency: 'MYR' })`.                                                                                                                   | No floating point drift; currency column on `weddings` leaves room for change.                                                                                                                        |
| D11 | **Dates stored as `date` + `time` (local wedding time, `Asia/Kuala_Lumpur` by default)**, timestamps as `timestamptz`.                                                                                                          | Wedding events are wall-clock events; storing them as UTC instants causes off-by-one-day countdowns.                                                                                                  |
| D12 | **PWA via `vite-plugin-pwa` (Workbox) with network-only for Supabase API and Storage.** Only the static app shell is precached.                                                                                                 | Prevents private data being served from a shared cache after logout or account switch.                                                                                                                |
| D13 | **Self-hosted fonts** (`@fontsource`): Cormorant Garamond (headings) + Inter (body).                                                                                                                                            | No third-party font requests, works offline, free.                                                                                                                                                    |
| D14 | **QR codes generated client-side** with the MIT-licensed `qrcode` package; the QR encodes only the public URL.                                                                                                                  | Free, no external service, no personal data in the code.                                                                                                                                              |

### 1.3 Layering in the frontend

| Layer          | Folder                                   | Rule                                                                              |
| -------------- | ---------------------------------------- | --------------------------------------------------------------------------------- |
| Presentation   | `pages/`, `components/`                  | Render + user interaction only. No `supabase.from()` calls.                       |
| Hooks          | `hooks/`                                 | TanStack Query wrappers around services; query keys in `lib/queryKeys.ts`.        |
| Business logic | `services/*` (pure helpers in `utils/`)  | Calculations (budget, countdown, percentages) are pure functions with unit tests. |
| Data access    | `services/*Service.ts`                   | Only place that calls Supabase. Returns typed domain objects, throws `AppError`.  |
| Validation     | `schemas/`                               | Zod schemas shared by forms and services.                                         |
| Shared         | `lib/`, `types/`, `utils/`, `constants/` | Config, error mapping, generated DB types.                                        |

---

## 2. Database ERD

```mermaid
erDiagram
  auth_users ||--|| profiles : "has"
  profiles ||--o| wedding_members : "is"
  weddings ||--|{ wedding_members : "has 1..2"
  weddings ||--o{ wedding_invitations : "issues"
  weddings ||--o{ wedding_events : "has"
  weddings ||--o{ savings : "has"
  savings ||--o{ savings_transactions : "history"
  weddings ||--o{ budget_categories : "has"
  budget_categories ||--o{ expenses : "groups"
  weddings ||--o{ guests : "has"
  weddings ||--o{ guest_rsvps : "receives"
  guests |o--o{ guest_rsvps : "matched to"
  guest_rsvps ||--o{ guest_rsvp_events : "attends"
  wedding_events ||--o{ guest_rsvp_events : "attended by"
  weddings ||--o{ task_categories : "has"
  task_categories |o--o{ preparation_tasks : "groups"
  weddings ||--o{ preparation_tasks : "has"
  weddings ||--o{ inspirations : "has"
  weddings ||--o{ vendors : "has"
  vendors ||--o{ vendor_payments : "has"
  budget_categories |o--o{ vendors : "budgeted in"
  weddings ||--o{ documents : "stores"
  preparation_tasks |o--o{ documents : "attachment"
  vendors |o--o{ documents : "attachment"
  expenses |o--o{ documents : "receipt"
  weddings ||--o{ gift_items : "lists"
  gift_items ||--o{ gift_reservations : "reserved by guests"
  weddings ||--o{ calendar_events : "has"
  preparation_tasks |o--o{ calendar_events : "related"
  wedding_events |o--o{ calendar_events : "related"
  vendors |o--o{ calendar_events : "related"
  weddings ||--o{ activities : "logs"
  weddings ||--o{ notifications : "notifies"
  profiles ||--o{ notifications : "receives"
  profiles ||--|| notification_preferences : "configures"
  weddings ||--o{ guestbook_messages : "receives"
  weddings ||--o{ public_rate_limits : "throttles"
```

Full column definitions live in `supabase/migrations/`. Every workspace table
has `id uuid`, `wedding_id uuid`, `created_at`, `updated_at`, `created_by`,
`updated_by` unless noted.

## 3. Relationship explanation

- **`profiles`** mirrors `auth.users` 1:1 (created by trigger on sign-up). It
  holds only the display name; email stays in `auth.users`.
- **`weddings`** is the workspace and also holds the public invitation settings
  (`public_code`, `is_published`, `invitation_message`, `dress_code`, feature
  toggles for RSVP, registry and guestbook, `rsvp_max_companions`).
- **`wedding_members`** links users to a wedding with a `role` (`bride` or
  `groom`) and `is_owner` (the person who created it). Unique on `user_id`.
- **`wedding_invitations`** records partner invitations: `email`, `role`,
  `token_hash`, `status` (`pending`, `accepted`, `revoked`, `expired`),
  `expires_at`. A partial unique index allows only one pending invitation per
  wedding.
- **`wedding_events`** are Tunang, Nikah, Majlis plus custom events. `is_public`
  controls whether the event appears on the invitation; `private_notes` is never
  returned by public functions.
- **Finance:** `savings` is one row per member (current amount, monthly
  contribution, target). `savings_transactions` is the monthly history; a
  trigger keeps `savings.current_amount` equal to the opening balance plus the
  transactions. `budget_categories` hold estimates; `expenses` belong to a
  category and carry `amount`, `amount_paid`, `paid_by` (`bride`, `groom`,
  `shared`), method, status, due date and optional receipt. Category actual,
  paid and outstanding are derived (view `budget_category_summary`), never
  stored twice.
- **Guests:** `guests` is the private list with `side` and `category`.
  `guest_rsvps` holds public submissions, optionally matched to a `guest_id` by
  the couple, with `guest_rsvp_events` as the many-to-many to events.
  A normalised `dedupe_key` (phone, or name when no phone) prevents duplicate
  submissions per wedding.
- **Preparation:** `task_categories` (editable) group `preparation_tasks`.
  Default Nikah tasks are seeded per wedding and can be edited or deleted, since
  requirements vary by state. `weddings.state_code` is stored for future
  state-specific templates, never assumed.
- **Vendors:** `vendors` optionally link to a `budget_category`;
  `vendor_payments` track deposits and instalments with due dates (feeds
  reminders and the calendar).
- **Documents:** metadata in `documents`, files in the private `documents`
  bucket under `{wedding_id}/...`. Optional links to a task, vendor or expense
  make documents double as attachments and receipts.
- **Registry:** `gift_items` with `quantity_desired`; `gift_reservations` store
  each guest reservation. Availability = desired minus active reservations,
  enforced inside `public_reserve_gift` under a row lock.
- **Calendar:** `calendar_events` are manual entries that may relate to a task,
  event or vendor. The calendar view also merges wedding events, task due dates
  and payment due dates at query time, so nothing is duplicated.
- **Collaboration:** `activities` (append-only, trigger written),
  `notifications` (per user), `notification_preferences` (per user),
  `guestbook_messages` (moderated).
- **`public_rate_limits`** counts public submissions per wedding, action and
  hashed client fingerprint per time window.

## 4. RLS security strategy

**Principle: deny by default, allow by membership, publish by function.**

1. **RLS enabled on every table in `public`**, including lookup tables. Tables
   with no policy for a role are unreadable to that role.
2. **Privileges are granted explicitly per table** (newer Supabase projects grant nothing by default; see `20261223000100_explicit_api_grants.sql`). **`anon` gets no table privileges at all** (`revoke all ... from anon`). Even
   a missing policy cannot leak to guests. Guests only get `execute` on the
   `public_*` functions.
3. **Membership helper:** `private.is_wedding_member(wedding_id)` is
   `SECURITY DEFINER`, `STABLE`, lives in a non-exposed `private` schema, and is
   wrapped as `(select private.is_wedding_member(wedding_id))` in policies so
   Postgres evaluates it once per statement (Supabase performance guidance).
4. **Standard workspace policy** (events, finance, guests, tasks, vendors,
   documents, gifts, calendar, inspirations):
   `for all to authenticated using (is_member) with check (is_member)`.
5. **Special cases**
   - `weddings`: select and update by members; insert and delete only through
     functions (`create_wedding`).
   - `wedding_members`: select by co-members; writes only through functions.
   - `wedding_invitations`: select by members, but `token_hash` is excluded by
     column privileges; writes only through functions.
   - `profiles`: a user reads their own profile and their partner's; updates only
     their own.
   - `activities`: select only; inserted by trigger.
   - `notifications`, `notification_preferences`: only the owning user.
   - `gift_reservations`, `guest_rsvps`, `guestbook_messages`: members read and
     moderate; inserts only via public functions.
6. **Audit fields are enforced by trigger** (`created_by`, `updated_by`,
   `updated_at`) and `wedding_id` is immutable on update, so a member cannot
   move a row into another workspace.
7. **Storage:** buckets `documents`, `receipts`, `inspirations` are private.
   Object paths start with `{wedding_id}/`; storage policies check
   `is_wedding_member((storage.foldername(name))[1]::uuid)`. Files are served
   with short-lived signed URLs (60 s for documents). `gift-images` is a
   public-read bucket (images the couple intends to show guests) with
   member-only writes.
8. **Public functions** (`public_get_invitation`, `public_submit_rsvp`,
   `public_reserve_gift`, `public_submit_guestbook`) check
   `weddings.is_published` and per-feature toggles, validate lengths and ranges,
   rate limit by fingerprint, lock rows (`select ... for update`) and return
   only allow-listed fields. They never return guest names, reservation
   details, budgets or private notes.
9. **Testing:** `supabase/tests/*.sql` run the migrations against a real
   Postgres and assert, as `anon`, bride, groom and an outsider, what each can
   and cannot read or write (`npm run test:db`). These run in CI.

## 5. Folder structure

```
.
├── .github/workflows/ci.yml        CI: lint, format, typecheck, unit, build, db, e2e
├── docs/                           ARCHITECTURE.md, DEPLOYMENT.md, PHASE reports
├── e2e/                            Playwright specs
├── public/                         static assets, icons (PWA in Phase 6)
├── scripts/test-db.sh              throwaway Postgres + migrations + RLS tests
├── supabase/
│   ├── config.toml                 Supabase CLI local stack config
│   ├── migrations/                 ordered, immutable SQL migrations
│   ├── functions/                  Deno Edge Functions
│   ├── tests/                      shim + RLS/function tests (SQL)
│   └── seed.sql                    clearly labelled development seed only
└── src/
    ├── app/                        App.tsx, providers, router
    ├── components/
    │   ├── ui/                     Button, Card, Field, Input, Alert, Spinner...
    │   ├── layout/                 AppShell, Sidebar, BottomNav, TopBar
    │   ├── auth/                   LoginForm, RegisterForm
    │   ├── dashboard/  wedding/  budget/  guests/  checklist/
    │   ├── vendors/  registry/  calendar/  notifications/  settings/
    ├── constants/                  navigation, domain constants
    ├── contexts/                   AuthContext, WeddingContext
    ├── hooks/                      useWedding, usePartnerInvitation...
    ├── lib/                        env, errors, queryClient, queryKeys, supabase/
    ├── pages/
    │   ├── auth/  dashboard/  onboarding/  public/
    ├── routes/                     route guards (UX only, security is in the DB)
    ├── schemas/                    Zod schemas
    ├── services/                   data access
    ├── test/                       test setup and helpers
    ├── types/                      database.ts (generated shape) + domain types
    └── utils/                      pure helpers with unit tests
```

## 6. Deployment architecture

```
GitHub (main) ──push/PR──► GitHub Actions CI (lint, types, tests, build, RLS tests)
      │
      ├──► Vercel or Cloudflare Pages (static build of dist/, SPA fallback)
      │        env: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_APP_URL
      │
      └──► Supabase project (free tier)
               migrations: `supabase db push` (from CI or locally, never manual edits)
               functions:  `supabase functions deploy send-partner-invitation`
               secrets:    APP_URL, RESEND_API_KEY (optional), EMAIL_FROM
               cron:       pg_cron + pg_net calls send-reminders daily (Phase 5)
```

Full instructions, environment variables and free-tier limits are in
[`DEPLOYMENT.md`](./DEPLOYMENT.md).

## 7. Development roadmap

| Phase                         | Scope                                                                                                                                                                                                                                                                                                                                      | Exit criteria                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| **1 Foundation** (this phase) | Vite + React + TS strict, Tailwind design system, lint/format/test tooling, CI, full schema + RLS + storage migrations, auth (register, login, logout, reset), workspace onboarding with default events, categories and tasks, partner invitation (create, email or link, accept, revoke), settings, minimal overview with real countdowns | `npm run verify` and `npm run test:db` green                |
| **2 Core management**         | Dashboard (finance, tasks, guests, upcoming, recent activity), timeline CRUD, budget and savings with charts, guest management with CSV import/export                                                                                                                                                                                      | Unit tests for every calculation, component tests for forms |
| **3 Preparation**             | Checklist, vendors with comparison and WhatsApp links, inspiration gallery, documents with signed URLs, calendar (month, week, agenda)                                                                                                                                                                                                     | Storage RLS tests for each bucket                           |
| **4 Public experience**       | Invitation page, QR (PNG + SVG), RSVP, registry with locked reservations, guestbook moderation, rate limiting                                                                                                                                                                                                                              | Concurrency test for gift reservation, privacy e2e as guest |
| **5 Collaboration**           | Activity page, notifications, preferences, reminders via scheduled Edge Function, Realtime updates                                                                                                                                                                                                                                         | Notification and reminder tests                             |
| **6 Production**              | PWA, responsive polish, RLS audit with three accounts, performance, deployment, custom domain                                                                                                                                                                                                                                              | Deployed URL passes e2e smoke                               |

## 8. Identified technical risks

| Risk                                                                  | Impact                                                     | Mitigation                                                                                                                                    |
| --------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase default SMTP only sends to team members, about 2 emails/hour | Sign-up confirmation and partner invitations fail silently | Configure custom SMTP (for example Resend free tier: 3,000/month, 100/day). Invitation has a copy-link fallback. Documented in DEPLOYMENT.md. |
| Free-tier projects pause after 7 days without activity                | App unreachable until resumed                              | Document; optional weekly CI ping; both partners using it daily makes this unlikely.                                                          |
| Leaky RLS (a new table without policies, or `anon` grants)            | Private finance and guest data exposed                     | Deny-by-default grants, RLS test suite in CI that asserts every public table has RLS enabled.                                                 |
| Gift over-reservation under concurrent guests                         | Two guests buy the same item                               | `select ... for update` on the item inside one function; quantity check and insert in one transaction; concurrency test.                      |
| Spam on public RSVP, registry and guestbook                           | Junk data, quota use                                       | Per-fingerprint rate limits in DB, honeypot field, length limits, guestbook moderation. Optional Cloudflare Turnstile (free) later.           |
| PWA caching private responses                                         | Data visible to the next user on a shared device           | Network-only for Supabase, clear query cache on sign-out, precache only static assets.                                                        |
| Timezone bugs in countdowns                                           | Wrong "days to go"                                         | Store `date` + `time`, compute in `Asia/Kuala_Lumpur`, unit tests across midnight.                                                            |
| Malaysian nikah requirements differ by state and change               | Misleading checklist                                       | Default tasks are generic and editable; no state rules hard-coded; UI note asks the couple to confirm with their state religious office.      |
| Storage free tier (1 GB)                                              | Uploads fail as photos accumulate                          | Client-side image downscaling before upload, 10 MB document limit, usage shown in settings (Phase 6).                                         |
| Supabase type drift                                                   | Runtime errors                                             | Regenerate `src/types/database.ts` with `supabase gen types` after each migration; checked in CI later.                                       |
| Losing the only owner account                                         | Locked out                                                 | Partner has equal permissions; account recovery through Supabase password reset.                                                              |

## Assumptions

- The bride creates the workspace by default, but the onboarding form lets the
  creator choose bride or groom, so either partner can start.
- One wedding per account; no multi-wedding planners.
- No wedding dates, names or personal details are seeded. Default events are
  created with empty dates for the couple to fill in.
- English UI with Malay wedding terms (Tunang, Nikah, Majlis, pelamin,
  hantaran). Locale for money and dates: `ms-MY`.
