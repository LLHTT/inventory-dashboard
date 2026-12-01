import { expect, test } from '@playwright/test';
import { externalRequests, openDashboard } from './support';

test('serves both fonts itself and calls no other host', async ({ page, baseURL }) => {
  const external = externalRequests(page, baseURL);
  await openDashboard(page);

  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
  });

  expect(loaded).toEqual(
    expect.arrayContaining(['IBM Plex Sans Variable', 'Plus Jakarta Sans Variable']),
  );
  expect(external).toEqual([]);
});
