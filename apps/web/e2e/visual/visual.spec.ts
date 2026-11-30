import { expect, test, type Page } from '@playwright/test';

const SCREENS = [
  {
    name: 'placeholder',
    path: '/',
    ready: (page: Page) => expect(page.getByRole('status')).toHaveText('API status: ok'),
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
