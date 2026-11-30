import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function violations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations;
}

test('the placeholder screen has no WCAG 2.2 A or AA violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('API status: ok');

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
