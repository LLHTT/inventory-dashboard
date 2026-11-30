import { expect, test } from '@playwright/test';

test('the production build shows the status from the mock', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('status')).toHaveText('API status: ok');
});

test('serves both fonts itself and calls no other host', async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol !== 'data:' && url.origin !== baseURL) external.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('API status: ok');

  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
  });

  expect(loaded).toEqual(
    expect.arrayContaining(['IBM Plex Sans Variable', 'Plus Jakarta Sans Variable']),
  );
  expect(external).toEqual([]);
});
