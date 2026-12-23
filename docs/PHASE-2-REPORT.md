# Phase 2 report: Core management

_Date: 23 December 2026_

## Features implemented

- **Dashboard overview:** countdowns for every event, a money card (total budget, committed spending, remaining or
  over budget, combined, bride's and groom's savings, savings progress), preparation progress (done, to do,
  overdue), guest totals by side and expected attendance, "Coming up" for the next 60 days (events, unfinished
  tasks, unpaid expenses, overdue items in red), and recent activity with who did it and when.
- **Wedding Timeline:** add, edit and delete events (Tunang, Nikah, Majlis or other) with date, start and end
  time, venue, address, Google Maps link (https only), expected guests, estimated budget, status, description,
  private notes and a "show on public invitation" switch for Phase 4.
- **Budget & Savings:**
  - Optional overall budget, otherwise the sum of category estimates.
  - Each partner's savings: starting balance, planned monthly amount, target, notes.
  - Record deposits and withdrawals, and see a monthly history.
  - Budget categories: add, edit and delete. A category that still has expenses cannot be deleted.
  - Expenses with amount, amount paid, due date, payment date, payer, method and notes, plus a category filter.
  - Two charts:
    - Spending against each category's estimate.
    - Who has paid: bride, groom or shared. Colours were checked for colour-blind separation, and every value
      is also written as text.
- **Guests:**
  - Add, edit and delete guests.
  - Search by name, phone or email, and filter by side, category and RSVP.
  - Cards on phones, a table on larger screens.
  - Totals for invitations, people (including companions), each side and expected attendance.
  - WhatsApp shortcut for Malaysian numbers.
  - CSV export, safe to open in Excel because spreadsheet formulas are neutralised.
  - CSV import with a preview and line-by-line errors. Accepts English and Malay headers such as
    Nama and Telefon. Up to 1,000 rows and 1 MB per file. Nothing is saved until you confirm.
- **Navigation:** Timeline, Budget and Guests are switched on in the sidebar and the mobile bottom bar.

## New and changed files (main ones)

- `supabase/migrations/20261223000200_expense_payment_status.sql`: payment status is derived by the
  database.
- `supabase/tests/020_planning_modules.sql`: 30 new database assertions.
- Services: `eventService`, `budgetService`, `savingsService`, `guestService`, `dashboardService`.
- Hooks: `useBudget`, `useSavings`, `useGuests`, `useDashboard`, `useWorkspaceMutation`, `useEditorState`.
- Schemas: `budget.ts`, `event.ts`, `guest.ts`. Utils: `money`, `budget`, `savings`, `tasks`, `guests`, `csv`,
  `guestCsv`, `upcoming`.
- UI kit: `Dialog` (native `<dialog>`), `ConfirmDialog`, `Select`, `Textarea`, `Checkbox`, `FormFields`,
  `PageHeader`, `StatTile`, `ProgressBar`. `Alert` can now be dismissed.
- Components: `components/budget/*`, `components/guests/*`, `components/wedding/*`, plus new dashboard cards.
- Pages: `TimelinePage`, `BudgetPage`, `GuestsPage`, and the rewritten `OverviewPage`.
- Tests: 16 new Vitest files, `e2e/workspace.spec.ts` with `e2e/support/mockBackend.ts`.

## Tests executed (all passing, 23 December 2026)

| Suite                                                        | Result                       |
| ------------------------------------------------------------ | ---------------------------- |
| ESLint (`--max-warnings 0`)                                  | 0 errors, 0 warnings         |
| Prettier check                                               | clean                        |
| TypeScript                                                   | 0 errors                     |
| Vitest unit + component                                      | 134 tests in 29 files passed |
| Production build                                             | succeeded                    |
| Database / RLS (`npm run test:db`, PostgreSQL 16)            | 104 assertions passed        |
| Playwright (desktop + mobile, Chrome, mocked API for /app/*) | 20 passed                    |

Bug found by the new browser tests and fixed: on phones, the budget table made the whole page zoom out. Hidden
screen-reader labels inside the scrolling table escaped it. The old overflow check missed this because mobile
browsers widen `innerWidth`. The check now uses `clientWidth`.

## Security review

- No new table without grants. Phase 2 only uses tables granted in `20261223000100`, and RLS limits every
  query to the couple's own wedding. The new SQL tests prove an outsider can neither read nor change guests,
  expenses, savings, the budget summary or activity.
- Values the app should not decide are computed in the database:
  - savings balance (cannot be overwritten)
  - payment status (cannot disagree with the amounts)
  - activity entries (written by triggers)
- Guest phone numbers and private notes are only visible to the two members. Nothing in Phase 2 is public.
- CSV export prefixes cells starting with `= + - @` so spreadsheets do not run them as formulas. CSV import
  validates every row with the same schema as the form, and the database checks it again.
- External links: maps links must be `https://`; WhatsApp links open with `noopener noreferrer`.

## Known issues and remaining technical debt

1. **The mobile bar is full.** It holds Overview, Timeline, Budget, Guests and Settings. Phase 3 adds a "More"
   menu so Checklist, Vendors and the rest fit.
2. **Big imports flood the activity feed.** A 250-guest import adds 250 "Created guest" entries. A single
   "Imported 250 guests" entry would be nicer.
3. **Live updates arrive in Phase 5.** Changes by your partner appear after a refresh or when you return to
   the tab, not instantly.
4. **Checklist links wait for Phase 3.** "Coming up" lists overdue tasks, but they only become clickable once
   the Checklist module ships.
5. **Phase 1 items are still open:** full-stack browser tests with a local Supabase, the Edge Function type
   check, and regenerating the database types.

## Next: Phase 3

Preparation checklist, inspiration board, vendors with payments, and documents (storage uploads).
