# Deployment

Free-tier stack: **Supabase** (database, auth, storage, functions) + **Vercel or
Cloudflare Pages** (static frontend) + **GitHub** (source and CI).

## 1. Supabase project

1. Create a project at supabase.com (choose the Singapore region for Malaysia).
2. Install the CLI locally: `npx supabase --version` (no global install needed).
3. Link and push migrations. Never edit production tables by hand; every change
   is a new file in `supabase/migrations/`.

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```

   **Or let GitHub do it:** add the repository secrets `SUPABASE_ACCESS_TOKEN`
   (from supabase.com/dashboard/account/tokens), `SUPABASE_DB_PASSWORD` and
   `SUPABASE_PROJECT_ID`, then run the **Deploy database** workflow from the
   Actions tab. It also runs automatically whenever migrations change on `main`.

4. **Auth settings** (Dashboard → Authentication):
   - Site URL: `https://your-domain.com`
   - Redirect URLs: `https://your-domain.com/**` (and your Vercel preview URL pattern if you use previews)
   - Email confirmations: **on**
   - Minimum password length: 8
5. **Custom SMTP (strongly recommended).** Supabase's built-in email only
   delivers to your project team's addresses and is heavily rate limited, so
   sign-up confirmations to your partner will not arrive without it.
   Dashboard → Authentication → SMTP Settings. Resend works well: create a
   free account, verify a domain, then use `smtp.resend.com`, port 465, user
   `resend`, password = your Resend API key.
6. Storage buckets are created by migration `20261218000700_storage.sql`.
   Nothing to configure by hand.
7. Regenerate types after every migration:
   `npx supabase gen types typescript --project-id <ref> > src/types/database.ts`

## 2. Partner invitation emails (optional)

Without this, the app still creates invitations and shows a link to share over
WhatsApp or any messenger.

```bash
npx supabase secrets set APP_URL=https://your-domain.com \
  RESEND_API_KEY=re_xxx EMAIL_FROM="The Wedding Journal <hello@your-domain.com>"
npx supabase functions deploy send-partner-invitation
```

Then set `VITE_ENABLE_INVITE_EMAILS=true` in the frontend environment and
redeploy. The function runs with the caller's JWT, never the service role key.

## 3. Frontend on Vercel

1. Import the GitHub repository. Framework preset: Vite. Build command
   `npm run build`, output `dist`.
2. Environment variables (Production and Preview):

   | Name                        | Value                                    |
   | --------------------------- | ---------------------------------------- |
   | `VITE_SUPABASE_URL`         | Project Settings → API → URL             |
   | `VITE_SUPABASE_ANON_KEY`    | Project Settings → API → anon public key |
   | `VITE_APP_URL`              | `https://your-domain.com`                |
   | `VITE_ENABLE_INVITE_EMAILS` | `true` or `false`                        |

   **Never add the `service_role` key** to any `VITE_` variable; it would be
   shipped to every browser.

3. Add `vercel.json` SPA fallback (already in repo) so deep links like
   `/join/...` load the app.

### Cloudflare Pages alternative

Build command `npm run build`, output `dist`, same variables. `public/_redirects`
(already in repo) provides the SPA fallback.

## 4. Custom domain

Add the domain in Vercel (or Cloudflare Pages), follow the DNS instructions,
then update Supabase Auth Site URL, Redirect URLs and the `APP_URL` function
secret to the new domain.

## 5. PWA

Implemented in Phase 6 (`vite-plugin-pwa`). Installability requires HTTPS,
which both hosts provide automatically.

## 6. Free-tier limits (checked December 2026)

| Service                         | Free allowance                                      | What it means here                                                                                 |
| ------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Supabase database               | 500 MB                                              | Years of planning data for one wedding.                                                            |
| Supabase storage                | 1 GB, 50 MB max upload                              | Documents and moodboard images. App limits documents to 10 MB and will downscale images (Phase 3). |
| Supabase egress                 | 5 GB + 5 GB cached                                  | Mostly guest invitation page views and images.                                                     |
| Supabase Edge Functions         | 500,000 invocations/month                           | Invitations and daily reminders use a tiny fraction.                                               |
| Supabase inactivity             | **Paused after 1 week without activity**            | Resume from the dashboard. Regular use prevents it.                                                |
| Supabase projects               | 2 active free projects                              | One for production, one optional for testing.                                                      |
| Supabase built-in email         | Team addresses only, low hourly limit               | Use custom SMTP (above).                                                                           |
| Resend                          | 3,000 emails/month, 100/day, 3 domains              | Plenty for confirmations, invites and reminders.                                                   |
| Vercel Hobby / Cloudflare Pages | Generous bandwidth for a personal site              | Personal, non-commercial use fits the Hobby terms.                                                 |
| Scheduled functions             | `pg_cron` + `pg_net` are available on free projects | Used for reminders in Phase 5.                                                                     |

Sources: supabase.com/pricing, resend.com/pricing.
