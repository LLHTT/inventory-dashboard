import { expect, test } from '@playwright/test';

const CONTROLS = 'button:enabled, input:enabled, select:enabled, textarea:enabled, [tabindex="0"]';

test.beforeEach(async ({ page }) => {
  await page.goto('/design-system');
  await expect(page.getByRole('heading', { level: 1, name: 'Design system' })).toBeVisible();
});

test('Tab reaches every enabled control and shows where the focus is', async ({ page }) => {
  const controls = page.locator(CONTROLS);
  const count = await controls.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    await page.keyboard.press('Tab');
    await expect(controls.nth(index)).toBeFocused();
    await expect(controls.nth(index)).toHaveCSS('outline-style', 'solid');
    await expect(controls.nth(index)).toHaveCSS('outline-width', '2px');
  }
});

test('controls operate by keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Try again' }).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.getByText('Retries: 2')).toBeVisible();

  const text = page.getByLabel('Text', { exact: true });
  await text.focus();
  await page.keyboard.type('Example');
  await expect(text).toHaveValue('Example');

  const choice = page.getByLabel('Example choice');
  await choice.focus();
  await page.keyboard.type('Example B');
  await expect(choice).toHaveValue('b');
});

test('a wide table scrolls by keyboard and the page does not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  const region = page.getByRole('region', { name: 'Wide example' });
  await region.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('a figure too wide for its tile stays on one line and scrolls by keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 800 });
  const tile = page.getByRole('group', { name: 'Very large figure' });
  await tile.focus();
  await page.keyboard.press('ArrowRight');

  await expect.poll(() => tile.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test('motion stops when the user prefers reduced motion', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Primary', exact: true });
  await expect(button).toHaveCSS('transition-duration', '0.15s');

  await page.emulateMedia({ reducedMotion: 'reduce' });

  await expect(button).toHaveCSS('transition-duration', '0s');
});
