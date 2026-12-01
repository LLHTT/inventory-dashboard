import { expect, test } from '@playwright/test';
import { logAction, openDashboard, openVehicle } from './support';

test('a figure too wide for its tile wraps and is shown whole', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto('/design-system');
  const tile = page.getByRole('group', { name: 'Very large figure' });
  const figure = tile.getByText('1,234,567,890,123,456,789.00');
  await expect(figure).toBeVisible();

  const size = await figure.evaluate((element) => ({
    hidden: element.scrollWidth - element.clientWidth,
    lines: element.clientHeight / parseFloat(getComputedStyle(element).lineHeight),
  }));

  expect(size.hidden).toBe(0);
  expect(size.lines).toBeGreaterThan(1);
});

test('the dashboard scrolls its wide tables, not the page, on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await openDashboard(page);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  const inventory = page.getByRole('region', { name: 'Inventory' });
  expect(
    await inventory.evaluate((element) => element.scrollWidth - element.clientWidth),
  ).toBeGreaterThan(0);
});

test('a vehicle with a long note does not scroll the page on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await openVehicle(page, 'N-DAY91', 91);
  await logAction(page, 'Under Review', `${'Averylongwordwithoutanybreak'.repeat(30)} end`);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
