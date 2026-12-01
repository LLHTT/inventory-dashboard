import { expect, type Page } from '@playwright/test';

// The demo controls the mock puts on the page.
declare global {
  interface Window {
    inventoryMock?: {
      delay(milliseconds: number, routeId?: string): void;
      fail(code: string, routeId?: string): void;
      clear(): void;
      reset(): void;
    };
  }
}

export const STORE = 'Northside Motors';

export async function signIn(page: Page, name = 'manager.a') {
  await page.getByLabel('Sign-in name').fill(name);
  await page.getByLabel('Password').fill('demo-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** Every region of the dashboard has its content. */
export async function dashboardReady(page: Page, store = STORE) {
  await expect(page.getByRole('heading', { level: 1, name: store })).toBeVisible();
  await expect(page.getByText(/^Last synced at/)).toBeVisible();
  await expect(page.getByLabel('Make')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Inventory' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Rows not imported' })).toBeVisible();
}

export async function openDashboard(page: Page, path = '/') {
  await page.goto(path);
  await signIn(page);
  await dashboardReady(page);
}

/** Requests to any other host than the app's own, from now on. */
export function externalRequests(page: Page, baseURL: string | undefined): string[] {
  const external: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol !== 'data:' && url.origin !== baseURL) external.push(request.url());
  });
  return external;
}

/** The cells of one table, row by row. */
export const rows = (page: Page, caption = 'Inventory') =>
  page
    .getByRole('region', { name: caption })
    .locator('tbody tr')
    .evaluateAll((found) =>
      found.map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent ?? '')),
    );

const TILES = ['Aging vehicles', 'Aging value', 'Average days in stock', '% of lot aging'];

/** The text of the four KPI tiles. */
export const tiles = (page: Page) =>
  Promise.all(TILES.map((name) => page.getByRole('group', { name }).innerText()));

/** Opens a listed vehicle from a dashboard filtered to its days in stock. */
export async function openVehicle(page: Page, stock: string, days: number) {
  await openDashboard(page, `/?minDays=${days}&maxDays=${days}`);
  await page.getByRole('link', { name: stock }).click();
  await vehicleReady(page, stock);
}

export async function vehicleReady(page: Page, stock: string) {
  await expect(page.getByRole('heading', { level: 1, name: `Vehicle ${stock}` })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Vehicle details' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
}

export async function logAction(page: Page, label: string, note = '') {
  await page.getByLabel('Action', { exact: true }).selectOption({ label });
  await page.getByLabel('Note (optional)').fill(note);
  await page.getByRole('button', { name: 'Save action' }).click();
  await expect(page.getByText('Action saved.')).toBeVisible();
}

/** One field of the vehicle details. */
export const detail = (page: Page, field: string) =>
  page
    .getByRole('region', { name: 'Vehicle details' })
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name: field, exact: true }) })
    .getByRole('cell')
    .nth(1);
