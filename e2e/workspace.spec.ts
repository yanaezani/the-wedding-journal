import { expect, test } from '@playwright/test';
import { signInWithMockWorkspace } from './support/mockBackend';

// Signed-in screens against a mocked API (synthetic data only).

test.beforeEach(async ({ page }) => {
  await signInWithMockWorkspace(page);
});

test('overview brings countdowns, money, guests and upcoming items together', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Welcome back, Test' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'At a glance' })).toBeVisible();
  await expect(page.getByText('Combined savings')).toBeVisible();
  await expect(page.getByText('Hall deposit')).toBeVisible();
  await expect(page.getByText('Created guest: Guest Alpha')).toBeVisible();
});

test('main modules are reachable from the navigation', async ({ page, isMobile }) => {
  await page.goto('/app');
  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true });
  for (const [label, heading] of [
    [isMobile ? 'Timeline' : 'Wedding Timeline', 'Wedding Timeline'],
    [isMobile ? 'Budget' : 'Budget & Savings', 'Budget & Savings'],
    ['Guests', 'Guests'],
  ] as const) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
});

test('guest list filters and exports a CSV', async ({ page }) => {
  await page.goto('/app/guests');
  await expect(page.getByText('Showing 3 of 3 guests')).toBeVisible();
  await page.getByLabel('Filter by side').selectOption('groom');
  await expect(page.getByText('Showing 2 of 3 guests')).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  expect((await download).suggestedFilename()).toMatch(/^guest-list-\d{4}-\d{2}-\d{2}\.csv$/);
});

test('adding an expense sends one write and closes the dialog', async ({ page }) => {
  const backend = await signInWithMockWorkspace(page);
  await page.goto('/app/budget');
  await page.getByRole('button', { name: 'Add expense' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add an expense' });
  await dialog.getByLabel('Description').fill('Florist deposit');
  await dialog.getByLabel(/Total amount/).fill('1200');
  await dialog.getByRole('button', { name: 'Add expense' }).click();
  await expect(dialog).toBeHidden();
  expect(backend.writes).toContain('POST expenses');
});

test('signed-in pages never scroll horizontally', async ({ page }) => {
  for (const path of ['/app', '/app/timeline', '/app/budget', '/app/guests', '/app/settings']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    // clientWidth, not innerWidth: mobile browsers widen innerWidth to fit overflowing content.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  }
});
