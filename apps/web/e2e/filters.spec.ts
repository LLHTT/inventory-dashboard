import { expect, test } from '@playwright/test';
import { openDashboard } from './support';

// A real browser reports text it cannot read as a number as empty; jsdom does not.
const FIX = 'Correct the days filter to see the vehicles.';

test('an entry that is not a number shows why and does not drop the filter', async ({ page }) => {
  await openDashboard(page, '/?minDays=30');
  const entry = page.getByLabel('Minimum days');

  await entry.press('End');
  await entry.pressSequentially('e');
  await entry.press('Enter');

  await expect(entry).toHaveAccessibleDescription('Enter a whole number of days.');
  await expect(page.getByText(FIX)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Inventory' })).toHaveCount(0);
  await expect(page).toHaveURL(/\?minDays=30$/);

  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(entry).toHaveValue('');
  await expect(entry).toHaveAccessibleDescription('');
  await expect(page.getByRole('region', { name: 'Inventory' })).toBeVisible();
});

test('an unreadable entry in an empty control can be reset', async ({ page }) => {
  await openDashboard(page);
  const entry = page.getByLabel('Maximum days');

  await entry.pressSequentially('e');
  await expect(page.getByText(FIX)).toBeVisible();

  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.getByText(FIX)).toHaveCount(0);
  await entry.pressSequentially('40');
  await expect(page).toHaveURL(/\?maxDays=40$/);
});
