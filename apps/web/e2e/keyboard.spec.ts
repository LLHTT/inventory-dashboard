import { expect, test, type Page } from '@playwright/test';
import { dashboardReady, openDashboard, signIn } from './support';

const CONTROLS = 'button:enabled, input:enabled, select:enabled, textarea:enabled, [tabindex="0"]';

/** Presses Tab through every enabled control, in order. */
async function tabThrough(page: Page) {
  const controls = page.locator(CONTROLS);
  const count = await controls.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    await page.keyboard.press('Tab');
    await expect(controls.nth(index)).toBeFocused();
    await expect(controls.nth(index)).toHaveCSS('outline-style', 'solid');
    await expect(controls.nth(index)).toHaveCSS('outline-width', '2px');
  }
}

test('Tab reaches every enabled control of the sign-in screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Sign-in name')).toBeVisible();

  await tabThrough(page);
});

test('a manager signs in, filters, pages and signs out by keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Sign-in name').focus();
  await page.keyboard.type('manager.a');
  await page.keyboard.press('Tab');
  await page.keyboard.type('demo-password');
  await page.keyboard.press('Enter');
  await dashboardReady(page);

  await page.getByRole('button', { name: 'Next page' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/page=2$/);
  // The focus stays with the results while the next page loads.
  await expect(page.getByRole('group', { name: 'Inventory results' })).toBeFocused();

  await page.getByLabel('Make').focus();
  await page.keyboard.type('Honda');
  await expect(page).toHaveURL(/make=Honda$/);

  await page.getByLabel('Minimum days').focus();
  await page.keyboard.type('91');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/make=Honda&minDays=91$/);

  await page.getByRole('button', { name: 'Sign out' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Sign-in name')).toBeVisible();
});

test('Tab reaches every enabled control of the dashboard', async ({ page }) => {
  await openDashboard(page);
  // From the top of the page, wherever signing in left the focus.
  await page.reload();
  await dashboardReady(page);

  await tabThrough(page);
});

test('the not-found screen is left by keyboard', async ({ page }) => {
  await page.goto('/nothing-here');
  await signIn(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Go to the dashboard' })).toBeVisible();

  await tabThrough(page);
  await page.keyboard.press('Enter');
  await dashboardReady(page);
});

test.describe('in the gallery', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/design-system');
    await expect(page.getByRole('heading', { level: 1, name: 'Design system' })).toBeVisible();
  });

  test('Tab reaches every enabled control and shows where the focus is', async ({ page }) => {
    await tabThrough(page);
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

  test('motion stops when the user prefers reduced motion', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Primary', exact: true });
    await expect(button).toHaveCSS('transition-duration', '0.15s');

    await page.emulateMedia({ reducedMotion: 'reduce' });

    await expect(button).toHaveCSS('transition-duration', '0s');
  });
});
