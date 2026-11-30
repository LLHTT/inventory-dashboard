import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('the placeholder screen has no WCAG 2.2 A or AA violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('API status: ok');

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  expect(results.violations).toEqual([]);
});
