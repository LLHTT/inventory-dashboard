import { expect, test } from '@playwright/test';
import { openVehicle, rows, vehicleReady } from './support';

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
