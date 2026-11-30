import { expect, test, type Page } from '@playwright/test';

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

const ok = (page: Page) => expect(page.getByRole('status')).toHaveText('API status: ok');

/** Signs in and returns the first aging vehicle with its history. */
function signInAndRead(page: Page) {
  return page.evaluate(async () => {
    const json = { 'content-type': 'application/json' };
    await fetch('/api/auth/login', {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ loginIdentifier: 'manager.a', password: 'demo-password' }),
    });
    const { csrfToken } = (await (await fetch('/api/auth/me')).json()) as { csrfToken: string };
    const list = (await (await fetch('/api/inventory?minDays=91')).json()) as {
      items: { id: string }[];
    };
    const id = list.items[0]?.id ?? '';
    const detail = (await (await fetch(`/api/vehicles/${id}`)).json()) as { history: unknown[] };
    return { id, csrfToken, events: detail.history.length };
  });
}

const historyOf = (page: Page, id: string) =>
  page.evaluate(async (vehicle) => {
    const response = await fetch(`/api/vehicles/${vehicle}`);
    const body = (await response.json()) as { history?: { actionCode: string }[] };
    return { status: response.status, codes: body.history?.map((event) => event.actionCode) };
  }, id);

test('keeps a logged action across a reload and removes it on reset', async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol !== 'data:' && url.origin !== baseURL) external.push(request.url());
  });
  await page.goto('/');
  await ok(page);
  const seeded = await signInAndRead(page);

  const status = await page.evaluate(async ({ id, csrfToken }) => {
    const response = await fetch(`/api/vehicles/${id}/actions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
      body: JSON.stringify({ actionCode: 'HOLD_FOR_CUSTOMER' }),
    });
    return response.status;
  }, seeded);
  expect(status).toBe(201);

  await page.reload();
  await ok(page);
  const kept = await historyOf(page, seeded.id);
  expect(kept.codes).toHaveLength(seeded.events + 1);
  expect(kept.codes?.[0]).toBe('HOLD_FOR_CUSTOMER');

  await Promise.all([
    page.waitForEvent('load'),
    page.evaluate(() => window.inventoryMock?.reset()),
  ]);
  await ok(page);
  expect((await historyOf(page, seeded.id)).status).toBe(401);
  expect((await signInAndRead(page)).events).toBe(seeded.events);
  expect(external).toEqual([]);
});

test('forces an error and a delay until they are cleared', async ({ page }) => {
  await page.goto('/');
  await ok(page);

  await page.evaluate(() => window.inventoryMock?.fail('INTERNAL', 'health'));
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('The API status could not be loaded.');

  await page.evaluate(() => {
    window.inventoryMock?.clear();
    window.inventoryMock?.delay(30_000, 'health');
  });
  await page.reload();
  await expect(page.getByRole('status')).toHaveText('Loading API status…');

  await page.evaluate(() => window.inventoryMock?.clear());
  await page.reload();
  await ok(page);
});
