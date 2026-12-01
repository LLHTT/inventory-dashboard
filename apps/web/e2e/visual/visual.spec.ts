import { expect, test, type Page } from '@playwright/test';
import { dashboardReady, signIn } from '../support';

const SCREENS = [
  {
    name: 'dashboard',
    path: '/',
    // Signs in first: the mock's data and dates are fixed, so the screen is too.
    ready: async (page: Page) => {
      await signIn(page);
      await dashboardReady(page);
    },
  },
  {
    name: 'gallery',
    path: '/design-system',
    ready: (page: Page) =>
      expect(page.getByRole('heading', { level: 1, name: 'Design system' })).toBeVisible(),
  },
];
const WIDTHS = [768, 1280];

for (const screen of SCREENS) {
  for (const width of WIDTHS) {
    test(`${screen.name} at ${width}px matches the approved image`, async ({ page, baseURL }) => {
      const external: string[] = [];
      page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.protocol !== 'data:' && url.origin !== baseURL) external.push(request.url());
      });
      await page.setViewportSize({ width, height: 800 });
      await page.goto(screen.path);
      await screen.ready(page);
      await page.evaluate(async () => void (await document.fonts.ready));

      await expect(page).toHaveScreenshot(`${screen.name}-${width}.png`, { fullPage: true });
      expect(external).toEqual([]);
    });
  }
}
