import { expect, test } from '@playwright/test';

import { collectPageErrors } from './helpers/routeHealth';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

test('anonymous: plays a track page and pauses it from the player bar', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await page.goto('/t/demo-archive-1');
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Play Midnight Broadcast', exact: true })
    .first()
    .click();
  await expect(page.getByTestId('now-playing-title')).toHaveText(
    'Midnight Broadcast',
  );
  await expect(page.getByTestId('player-loading-spinner')).toHaveCount(0);
  await page.getByTestId('player-pause-button').click();
  await expect(page.getByTestId('player-play-button')).toBeVisible();
  expect(errors).toEqual([]);
});

test('anonymous: reactions ask to log in while likes save locally to Library', async ({
  page,
}) => {
  await page.goto('/t/demo-archive-1');
  const main = page.getByRole('main');
  await expect(
    main.getByRole('button', { name: 'Log in to react' }),
  ).toBeVisible();
  await main
    .getByRole('button', { name: 'Like Midnight Broadcast', exact: true })
    .click();
  await page.goto('/library/favorites');
  await expect(page.getByText('Midnight Broadcast')).toBeVisible();
});

test('anonymous: searches and opens a track result', async ({ page }) => {
  await page.goto('/search?q=night');
  await expect(
    page.getByRole('heading', { level: 1, name: /Results for/ }),
  ).toBeVisible();
  await page
    .getByRole('main')
    .getByRole('link', { name: 'Midnight Broadcast' })
    .first()
    .click();
  await expect(page).toHaveURL(/\/t\/northern-lights-archive-2$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Midnight Broadcast' }),
  ).toBeVisible();
});

test('anonymous: Studio offers a sample-data preview or sign-in', async ({
  page,
}) => {
  await page.goto('/studio');
  await expect(
    page.getByText('Explore Studio with sample data or sign in'),
  ).toBeVisible();
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Explore studio' })
    .click();
  const banner = page.getByTestId('studio-preview-banner');
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByLabel('Password')).toBeVisible();
});

test('anonymous: reset password needs an email before it sends', async ({
  page,
}) => {
  await page.goto('/forgot-password');
  const send = page.getByRole('button', { name: 'Send reset link' });
  await expect(send).toBeDisabled();
  await page.getByLabel('Email').fill('liina@example.com');
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
});

test('anonymous: opens a channel page from Live now', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('main')
    .getByRole('link', { name: 'Northern Lights' })
    .first()
    .click();
  await expect(page).toHaveURL(/\/channel\/northern-lights$/);
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
});

test('anonymous: opens a Tahti news post in its dialog', async ({ page }) => {
  await page.goto('/news');
  await expect(
    page.getByRole('heading', { name: 'Platform news', level: 1 }),
  ).toBeVisible();
  await page
    .getByRole('main')
    .getByRole('button', { name: /^Tahti is open/ })
    .click();
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('heading', { name: /^Tahti is open/ }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('heading', { name: 'Platform news', level: 1 }),
  ).toBeVisible();
});

test('anonymous: Show queue opens the signed-out queue popover after a track plays', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await page.goto('/t/demo-archive-1');
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Play Midnight Broadcast', exact: true })
    .first()
    .click();
  await expect(page.getByTestId('now-playing-title')).toHaveText(
    'Midnight Broadcast',
  );
  await page.getByRole('button', { name: /Show queue/i }).click();
  await expect(page.getByTestId('signed-out-queue-popover')).toBeVisible();
  await expect(
    page.getByTestId('signed-out-queue-popover').getByTestId('sidebar-queue'),
  ).toBeVisible();
  await expect(page.getByTestId('right-rail')).toHaveCount(0);
  expect(errors).toEqual([]);
});
