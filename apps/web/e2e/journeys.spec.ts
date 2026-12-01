import { expect, test } from '@playwright/test';
import { dashboardReady, rows, signIn, STORE, tiles } from './support';

// Journeys of docs/frontend-plan.md §6, against the mock in the production build.
test('J1 steps 1–4 and 8: sign in, read the dashboard, filter, reload and sign out', async ({
  page,
}) => {
  await test.step('1. A store A manager signs in', async () => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
    await signIn(page);
  });

  await test.step('2. Store, sync time, synthetic data and the oldest aging vehicle', async () => {
    await dashboardReady(page);
    await expect(page.getByText(/^Last synced at Nov 27, 2026/)).toBeVisible();
    await expect(page.getByText('Synthetic data')).toBeVisible();
    const [first] = await rows(page);
    expect(first?.[0]).toBe('N-HOLD');
    expect(first?.[5]).toBe('150');
    expect(first?.[7]).toBe('Aging');
  });

  const all = await tiles(page);

  await test.step('3. KPIs match the seed data', async () => {
    // Counted from the table itself, over both pages.
    const seen = await rows(page);
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByText(/^Page 2 of 2/)).toBeVisible();
    seen.push(...(await rows(page)));
    const aging = seen.filter((row) => row[7] === 'Aging');
    await expect(page.getByRole('group', { name: 'Aging vehicles' })).toContainText(
      String(aging.length),
    );
    const value = aging.reduce((sum, row) => sum + (Number(row[6]?.replace(/[$,]/g, '')) || 0), 0);
    await expect(page.getByRole('group', { name: 'Aging value' })).toContainText(
      value.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
    );
  });

  await test.step('4. Filtering updates rows, KPIs and the address, and survives reload', async () => {
    await page.getByLabel('Make').selectOption('Honda');
    await page.getByLabel('Minimum days').fill('91');
    await expect(page).toHaveURL(/\?make=Honda&minDays=91$/);
    await expect(page.getByRole('group', { name: '% of lot aging' })).toContainText('100%');
    const filtered = await rows(page);
    expect(filtered.length).toBeGreaterThan(0);
    for (const row of filtered) {
      expect(row[2]).toBe('Honda');
      expect(Number(row[5])).toBeGreaterThanOrEqual(91);
    }
    const figures = await tiles(page);
    expect(figures).not.toEqual(all);

    await page.reload();
    await dashboardReady(page);
    expect(await rows(page)).toEqual(filtered);
    expect(await tiles(page)).toEqual(figures);
    await expect(page.getByLabel('Make')).toHaveValue('Honda');
    await expect(page.getByLabel('Minimum days')).toHaveValue('91');
  });

  await test.step('8. After sign-out the dashboard is blocked', async () => {
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByLabel('Sign-in name')).toBeVisible();
    await page.goBack();
    await expect(page.getByLabel('Sign-in name')).toBeVisible();
    await page.goto('/');
    await expect(page.getByLabel('Sign-in name')).toBeVisible();
    await expect(page.getByRole('heading', { name: STORE })).toHaveCount(0);
    await expect(page.getByRole('table')).toHaveCount(0);
  });
});

test('J3: the data-quality panel lists every code and import exception', async ({ page }) => {
  await page.goto('/');
  await signIn(page);
  await dashboardReady(page);

  const problems = (await rows(page, 'Vehicles with data-quality problems')).map((row) => row[4]);
  for (const code of [
    'MISSING_IN_STOCK_SINCE',
    'INVALID_IN_STOCK_SINCE',
    'MISSING_VIN',
    'INVALID_VIN',
    'DUPLICATE_VIN',
    'MISSING_PRICE',
    'UNKNOWN_STATUS',
    'MISSING_MAKE_MODEL',
    'UNKNOWN_INVENTORY_TYPE',
    'INVALID_MODEL_YEAR',
  ]) {
    expect(problems.join(), code).toContain(`(${code})`);
  }

  const exceptions = await rows(page, 'Rows not imported');
  expect(exceptions.map((row) => row[0]).sort()).toEqual([
    'The row could not be read (UNPARSEABLE_ROW)',
    'The row names another store (STORE_MISMATCH)',
  ]);
  expect(exceptions.map((row) => row[1]).join()).toContain('N-BROKEN');
  expect(exceptions.map((row) => row[1]).join()).toContain('X-900');
});
