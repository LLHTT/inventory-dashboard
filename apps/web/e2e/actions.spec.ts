import { expect, test, type Page } from '@playwright/test';
import { openVehicle, rows, signIn, vehicleReady } from './support';

test('a double-click while saving is slow logs one event', async ({ page }) => {
  await openVehicle(page, 'N-DAY91', 91);
  await page.evaluate(() => window.inventoryMock?.delay(1500, 'logAction'));
  await page.getByLabel('Action', { exact: true }).selectOption({ label: 'Under Review' });

  await page.getByRole('button', { name: 'Save action' }).dblclick();
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await expect(page.getByText('Action saved.')).toBeVisible();
  await expect.poll(async () => (await rows(page, 'Action history')).length).toBe(1);

  // A second request would still be on its way; the stored log is read afresh.
  await page.evaluate(() => window.inventoryMock?.clear());
  await page.reload();
  await vehicleReady(page, 'N-DAY91');
  expect(await rows(page, 'Action history')).toHaveLength(1);
});

test('going back after another manager signed in applies no earlier filters', async ({
  page,
  context,
}) => {
  await openVehicle(page, 'N-DAY91', 91);
  const harbor = (tab: Page) => tab.getByRole('heading', { level: 1, name: 'Harbor Auto' });
  // A second tab of the same browser: sign out there and sign in as manager B.
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: 'Sign out' }).click();
  await signIn(other, 'manager.b');
  await expect(harbor(other)).toBeVisible();

  // This tab held a store A vehicle, which manager B cannot see.
  await expect(
    page.getByRole('heading', { level: 1, name: 'Vehicle not found' }),
  ).toBeVisible();
  // Back to the filtered dashboard that manager A saw.
  await page.goBack();
  await expect(harbor(page)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});
