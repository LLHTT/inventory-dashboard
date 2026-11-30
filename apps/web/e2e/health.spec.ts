import { expect, test } from '@playwright/test';

test('the production build shows the status from the mock', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('status')).toHaveText('API status: ok');
});
