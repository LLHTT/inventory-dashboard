import { expect, test } from '@playwright/test';
import {
  dashboardReady,
  detail,
  logAction,
  openVehicle,
  rows,
  signIn,
  STORE,
  tiles,
  vehicleReady,
} from './support';

// Journeys of docs/frontend-plan.md §6, against the mock in the production build.
test('J1: sign in, read the dashboard, filter, log an action and sign out', async ({ page }) => {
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

  const listed = await rows(page);
  const figures = await tiles(page);
  const history = () => rows(page, 'Action history');

  await test.step("5. An aging vehicle's page shows its history", async () => {
    await page.getByRole('link', { name: 'N-SHARED' }).click();
    await vehicleReady(page, 'N-SHARED');
    await expect(detail(page, 'Aging')).toHaveText('Aging');
    expect((await history()).map((row) => row[1])).toEqual([
      'Price Reduction Planned',
      'Under Review',
    ]);
    await page.getByRole('link', { name: 'Back to dashboard' }).click();
    await dashboardReady(page);
  });

  await test.step('6. A logged action becomes current and keeps earlier events', async () => {
    await page.getByRole('link', { name: 'N-DAY91' }).click();
    await vehicleReady(page, 'N-DAY91');
    await logAction(page, 'Under Review', 'First look');
    await expect(detail(page, 'Current action')).toHaveText('Under Review');
    const [first] = await history();

    await logAction(page, 'Price Reduction Planned');
    await expect(detail(page, 'Current action')).toHaveText('Price Reduction Planned');
    const events = await history();
    expect(events).toHaveLength(2);
    expect(events[0]?.[1]).toBe('Price Reduction Planned');
    expect(events[1]).toEqual(first);
  });

  await test.step('7. The dashboard row shows that action', async () => {
    await page.getByRole('link', { name: 'Back to dashboard' }).click();
    await expect(page).toHaveURL(/\?make=Honda&minDays=91$/);
    await dashboardReady(page);
    const expected = listed.map((row) =>
      row[0] === 'N-DAY91' ? [...row.slice(0, 8), 'Price Reduction Planned'] : row,
    );
    await expect.poll(() => rows(page)).toEqual(expected);
    expect(await tiles(page)).toEqual(figures);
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
  // BR-43: another store's row is never shown.
  expect(exceptions.map((row) => row[1]).join()).not.toContain('X-900');
});

test("J2: a store A manager sees a store B vehicle's address as not found", async ({
  page,
  browser,
  baseURL,
}) => {
  // The address is read as manager B, in a browser of its own.
  const other = await browser.newContext({ baseURL });
  const theirs = await other.newPage();
  await theirs.goto('/');
  await signIn(theirs, 'manager.b');
  const link = theirs.getByRole('link', { name: 'H-001' });
  const address = await link.getAttribute('href');
  await other.close();
  expect(address).toMatch(/^\/vehicles\//);

  await page.goto(address ?? '');
  await signIn(page);

  await expect(page.getByRole('heading', { level: 1, name: 'Vehicle not found' })).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByText('H-001')).toHaveCount(0);
});

test('J4: a vehicle that is not aging offers no action form', async ({ page }) => {
  await openVehicle(page, 'N-DAY90', 90);

  await expect(page.getByText('Actions can be logged only on aging vehicles.')).toBeVisible();
  await expect(page.getByLabel('Action', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save action' })).toHaveCount(0);
});
