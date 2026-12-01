import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openDashboard, signIn } from './support';

async function violations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations;
}

test('the sign-in screen has no WCAG 2.2 A or AA violations, also with errors', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Sign-in name')).toBeVisible();
  expect(await violations(page)).toEqual([]);

  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Enter your password.')).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test('the dashboard has no WCAG 2.2 A or AA violations', async ({ page }) => {
  await openDashboard(page);

  expect(await violations(page)).toEqual([]);
});

test('the dashboard without results or with failures has no violations', async ({ page }) => {
  await page.goto('/?make=Nothing');
  await signIn(page);
  await expect(page.getByText('No vehicles match these filters.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Rows not imported' })).toBeVisible();
  expect(await violations(page)).toEqual([]);

  await page.evaluate(() => window.inventoryMock?.fail('INTERNAL', 'dataQuality'));
  await page.reload();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test('the not-found screen has no WCAG 2.2 A or AA violations', async ({ page }) => {
  await page.goto('/nothing-here');
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();

  expect(await violations(page)).toEqual([]);
});

test('the gallery has no WCAG 2.2 A or AA violations, also after a reload', async ({ page }) => {
  const title = page.getByRole('heading', { level: 1, name: 'Design system' });
  await page.goto('/design-system');
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();

  expect(await violations(page)).toEqual([]);
});
