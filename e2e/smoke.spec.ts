import { expect, test } from '@playwright/test';

// Smoke tests that need no backend. Full-stack journeys (registration,
// invitation acceptance, collaboration) run against a local Supabase stack;
// see docs/TESTING.md.

test('landing page invites the couple to begin', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'A little space for our forever.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Begin your journal' })).toBeVisible();
});

test('private dashboard redirects signed-out visitors to sign in', async ({ page }) => {
  await page.goto('/app/settings');
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fsettings$/);
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
});

test('login form validates input before contacting the server', async ({ page }) => {
  let authRequests = 0;
  page.on('request', (request) => {
    if (request.url().includes('/auth/v1/')) authRequests += 1;
  });

  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByText('Please enter your email.')).toBeVisible();
  expect(authRequests).toBe(0);
});

test('unknown routes show a not found page', async ({ page }) => {
  await page.goto('/does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('pages never scroll horizontally on small screens', async ({ page }) => {
  for (const path of ['/', '/login', '/register']) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  }
});
