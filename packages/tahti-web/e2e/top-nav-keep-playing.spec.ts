import { expect, test, type Page } from '@playwright/test';

import { signIn } from './helpers/auth';

async function expectStillPlaying(page: Page): Promise<void> {
  await expect(page.getByTestId('player-pause-button').first()).toBeVisible();
  expect(
    await page.evaluate(
      () => (window as unknown as { __topNavDoc?: number }).__topNavDoc,
    ),
  ).toBe(1);
}

async function openAccountMenu(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Signed in as/ }).click();
}

test('top nav destinations keep the same track playing in the same document', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await signIn(page);
  await page.goto('/u/northern-lights');
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Play Aurora Drift ·/ })
    .click();
  await expect(page.getByTestId('player-pause-button').first()).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { __topNavDoc?: number }).__topNavDoc = 1;
  });

  await openAccountMenu(page);
  await page.getByRole('menuitem', { name: 'Notifications' }).click();
  await page.getByRole('link', { name: 'See all' }).click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expectStillPlaying(page);

  await openAccountMenu(page);
  await page.getByRole('menuitem', { name: 'Messages' }).click();
  await page.getByRole('menuitem', { name: 'Open all' }).click();
  await expect(page).toHaveURL(/\/messages$/);
  await expectStillPlaying(page);

  await openAccountMenu(page);
  await page.getByRole('menuitem', { name: 'Studio' }).click();
  await expect(page).toHaveURL(/\/studio/);
  await expectStillPlaying(page);

  await openAccountMenu(page);
  await page.getByRole('menuitem', { name: 'My artist profile' }).click();
  await expect(page).toHaveURL(/\/u\//);
  await expectStillPlaying(page);

  await page.getByRole('link', { name: 'Tahti home' }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expectStillPlaying(page);
});
