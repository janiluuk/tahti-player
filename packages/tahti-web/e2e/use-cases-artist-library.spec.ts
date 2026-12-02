import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signIn } from './helpers/auth';

async function open(page: Page, path: string) {
  await page.goto(path);
  await acknowledgeGuidelines(page);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
});

test('artist: renames a playlist, drops a track and saves', async ({
  page,
}) => {
  await open(page, '/studio/collections');
  const main = page.getByRole('main');
  await main.getByRole('link', { name: 'Edit Favorites mix' }).click();

  await main.getByLabel('Name', { exact: true }).fill('Late night favorites');
  await main
    .getByLabel('Description', { exact: true })
    .fill('Tracks for the drive home.');
  const sketch = main.getByRole('row', { name: /^Studio sketch A/ });
  await sketch.getByRole('button', { name: 'Remove from list' }).click();
  const confirm = page.getByRole('dialog', {
    name: 'Remove "Studio sketch A"?',
  });
  await confirm.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(confirm).toHaveCount(0);
  await expect(sketch).toHaveCount(0);
  await expect(main.getByText('6 items')).toBeVisible();

  await main.getByRole('button', { name: 'Save', exact: true }).click();
  await main.getByRole('button', { name: 'Done editing' }).click();
  await expect(
    main.getByRole('heading', { level: 1, name: 'Late night favorites' }),
  ).toBeVisible();
  await expect(main.getByText('Tracks for the drive home.')).toBeVisible();

  await main.getByRole('link', { name: 'Back to Collections' }).click();
  await expect(
    page
      .getByRole('main')
      .getByRole('link', { name: 'Late night favorites', exact: true }),
  ).toBeVisible();
});

test('artist: a played track lands in Listening history and Clear all empties it', async ({
  page,
}) => {
  await open(page, '/u/northern-lights');
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Play Aurora Drift/ })
    .first()
    .click();
  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await page.getByRole('tab', { name: 'History' }).click();
  await page.getByRole('tab', { name: 'Listening history' }).click();
  const history = page.getByRole('tabpanel', { name: 'Listening history' });
  await expect(
    history.getByRole('button', { name: 'Aurora Drift' }),
  ).toBeVisible();

  await history.getByRole('searchbox', { name: 'Filter history' }).fill('zzz');
  await expect(
    history.getByRole('button', { name: 'Aurora Drift' }),
  ).toHaveCount(0);
  await history.getByRole('searchbox', { name: 'Filter history' }).fill('');

  await history.getByRole('button', { name: 'Clear all' }).click();
  await expect(
    history.getByRole('button', { name: 'Aurora Drift' }),
  ).toHaveCount(0);
});

test('artist: follows a channel, finds it under Following and unfollows', async ({
  page,
}) => {
  await open(page, '/u/midnight-cartography');
  const follow = page
    .getByRole('main')
    .getByRole('button', { name: 'Follow Midnight Cartography' });
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  await follow.click();
  await expect(follow).toHaveAttribute('aria-pressed', 'true');
  await expect(follow).toHaveText('Following');

  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await page.getByRole('tab', { name: 'Following' }).click();
  const channel = page
    .getByRole('main')
    .getByRole('link', { name: /^Midnight Cartography @midnight-cartography/ });
  await expect(channel).toBeVisible();

  await channel.click();
  await follow.click();
  await expect(follow).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await page.getByRole('tab', { name: 'Following' }).click();
  await expect(
    page.getByRole('main').getByRole('link', { name: /^Northern Lights/ }),
  ).toBeVisible();
  await expect(channel).toHaveCount(0);
});
