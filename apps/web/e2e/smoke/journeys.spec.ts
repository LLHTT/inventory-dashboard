// J1 and J2 of docs/frontend-plan.md §6 against the real API and database. The clock is
// real, so nothing here depends on the date: it holds on any day after the seed's own.
import { expect, test, type Page } from '@playwright/test';
import {
  dashboardReady,
  detail,
  externalRequests,
  logAction,
  rows,
  signIn,
  STORE,
  tiles,
  vehicleReady,
} from '../support';

/** Both pages of the unfiltered list. */
async function everyRow(page: Page) {
  const seen = await rows(page);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText(/^Page 2 of 2/)).toBeVisible();
  seen.push(...(await rows(page)));
  await page.getByRole('button', { name: 'Previous page' }).click();
  await expect(page.getByText(/^Page 1 of 2/)).toBeVisible();
  return seen;
}

test('J1: sign in, read the dashboard, filter, log an action and sign out', async ({
  page,
  baseURL,
}) => {
  const external = externalRequests(page, baseURL);

  await test.step('1. A store A manager signs in', async () => {
    await page.goto('/');
    await signIn(page);
  });

  await test.step('2. Store, sync time, synthetic data and the oldest aging vehicle', async () => {
    await dashboardReady(page);
    await expect(page.getByText('Synthetic data')).toBeVisible();
    // The app that is run holds no mock.
    expect(await page.evaluate(() => 'inventoryMock' in window)).toBe(false);
    expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  });

  await test.step('3. KPIs match the listed vehicles', async () => {
    const seen = await everyRow(page);
    const aging = seen.filter((row) => row[7] === 'Aging');
    const days = aging.map((row) => Number(row[5]));
    expect(aging.length).toBeGreaterThan(0);
    expect(seen[0]?.[7]).toBe('Aging');
    expect(Number(seen[0]?.[5])).toBe(Math.max(...days));
    await expect(page.getByRole('group', { name: 'Aging vehicles' })).toContainText(
      String(aging.length),
    );
    const value = aging.reduce((sum, row) => sum + (Number(row[6]?.replace(/[$,]/g, '')) || 0), 0);
    await expect(page.getByRole('group', { name: 'Aging value' })).toContainText(
      value.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
    );
  });

  const all = await tiles(page);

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
    await expect.poll(async () => (await history()).length).toBe(2);
    const events = await history();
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

  expect(external).toEqual([]);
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
});
