import { expect, test } from '@playwright/test';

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
