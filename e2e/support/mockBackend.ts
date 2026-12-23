import type { Page } from '@playwright/test';

/**
 * A signed-in session against a fake Supabase REST API, for UI tests that need
 * no real backend. All data is synthetic. Security itself is tested against
 * real Postgres in supabase/tests (npm run test:db).
 */

const USER_ID = 'e2e-user-bride';
const WEDDING_ID = 'e2e-wedding';
const now = new Date();
const isoDay = (offsetDays: number) =>
  new Date(now.getTime() + offsetDays * 86_400_000).toISOString().slice(0, 10);
const audit = {
  created_at: now.toISOString(),
  updated_at: now.toISOString(),
  created_by: USER_ID,
  updated_by: USER_ID,
};

const user = {
  id: USER_ID,
  aud: 'authenticated',
  role: 'authenticated',
  email: 'bride@example.test',
  user_metadata: { display_name: 'Test Bride' },
  app_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
};

const wedding = {
  id: WEDDING_ID,
  name: 'Test Wedding Journal',
  bride_name: 'Test Bride',
  groom_name: 'Test Groom',
  currency: 'MYR',
  timezone: 'Asia/Kuala_Lumpur',
  state_code: null,
  budget_target: 50000,
  public_code: 'e2etestcode1',
  is_published: false,
  invitation_message: '',
  dress_code: '',
  additional_info: '',
  rsvp_enabled: true,
  rsvp_max_companions: 2,
  registry_enabled: false,
  guestbook_enabled: false,
  ...audit,
};

const member = {
  id: 'e2e-member',
  wedding_id: WEDDING_ID,
  user_id: USER_ID,
  role: 'bride',
  is_owner: true,
  joined_at: '2026-01-01T00:00:00Z',
};

const event = (id: string, name: string, category: string, eventDate: string | null, sortOrder: number) => ({
  id,
  wedding_id: WEDDING_ID,
  name,
  category,
  event_date: eventDate,
  start_time: eventDate ? '11:00:00' : null,
  end_time: null,
  venue: eventDate ? 'Test Hall' : '',
  address: '',
  maps_url: null,
  expected_guests: null,
  estimated_budget: null,
  description: '',
  status: 'planning',
  private_notes: '',
  is_public: false,
  sort_order: sortOrder,
  ...audit,
});

const category = (id: string, name: string, estimated: number, sortOrder: number) => ({
  id,
  wedding_id: WEDDING_ID,
  name,
  estimated_amount: estimated,
  notes: '',
  is_default: true,
  sort_order: sortOrder,
  ...audit,
});

const guest = (
  id: string,
  fullName: string,
  side: 'bride' | 'groom',
  rsvp: string,
  phone: string | null,
) => ({
  id,
  wedding_id: WEDDING_ID,
  full_name: fullName,
  phone,
  email: null,
  category: 'friends',
  side,
  companions: 1,
  rsvp_status: rsvp,
  invitation_status: 'sent',
  dietary_requirements: '',
  private_notes: '',
  ...audit,
});

const TABLES: Record<string, unknown[]> = {
  weddings: [wedding],
  wedding_members: [member],
  profiles: [{ id: USER_ID, display_name: 'Test Bride', avatar_path: null, ...audit }],
  wedding_invitations: [],
  wedding_events: [
    event('ev-1', 'Tunang', 'tunang', isoDay(20), 1),
    event('ev-2', 'Nikah', 'nikah', isoDay(200), 2),
    event('ev-3', 'Majlis', 'majlis', null, 3),
  ],
  budget_categories: [category('cat-1', 'Venue', 20000, 1), category('cat-2', 'Attire', 6000, 2)],
  expenses: [
    {
      id: 'exp-1',
      wedding_id: WEDDING_ID,
      category_id: 'cat-1',
      description: 'Hall deposit',
      amount: 8000,
      amount_paid: 2000,
      due_date: isoDay(10),
      payment_date: null,
      paid_by: 'groom',
      payment_method: 'bank_transfer',
      payment_status: 'partially_paid',
      receipt_path: null,
      notes: '',
      ...audit,
    },
  ],
  savings: [
    {
      id: 'sav-1',
      wedding_id: WEDDING_ID,
      user_id: USER_ID,
      opening_balance: 3000,
      current_amount: 4500,
      monthly_contribution: 500,
      target_amount: 20000,
      notes: '',
      ...audit,
    },
  ],
  savings_transactions: [
    {
      id: 'tx-1',
      wedding_id: WEDDING_ID,
      savings_id: 'sav-1',
      amount: 1500,
      transaction_date: isoDay(-5),
      note: 'Bonus',
      ...audit,
    },
  ],
  guests: [
    guest('g-1', 'Guest Alpha', 'bride', 'attending', '012-345 6789'),
    guest('g-2', 'Guest Beta', 'groom', 'pending', null),
    guest('g-3', 'Guest Gamma', 'groom', 'declined', null),
  ],
  preparation_tasks: [
    { id: 't-1', title: 'Book the venue', status: 'completed', due_date: isoDay(-30) },
    { id: 't-2', title: 'Send invitations', status: 'not_started', due_date: isoDay(-1) },
  ],
  activities: [
    {
      id: 'a-1',
      wedding_id: WEDDING_ID,
      actor_id: USER_ID,
      action: 'created',
      entity_type: 'guests',
      entity_id: 'g-1',
      summary: 'Created guest: Guest Alpha',
      created_at: now.toISOString(),
    },
  ],
};

export async function signInWithMockWorkspace(page: Page): Promise<{ writes: string[] }> {
  const writes: string[] = [];
  await page.route('**/rest/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const table = url.pathname.split('/rest/v1/')[1] ?? '';
    if (request.method() !== 'GET') {
      writes.push(`${request.method()} ${table}`);
      await route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
      return;
    }
    const rows = TABLES[table] ?? [];
    const accept = (await request.headerValue('accept')) ?? '';
    const single = accept.includes('vnd.pgrst.object');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(single ? (rows[0] ?? null) : rows),
    });
  });
  await page.route('**/auth/v1/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) }),
  );
  const session = {
    access_token: 'e2e.fake.token',
    refresh_token: 'e2e-refresh',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user,
  };
  await page.addInitScript((value) => {
    localStorage.setItem('sb-127-auth-token', value);
  }, JSON.stringify(session));
  return { writes };
}
