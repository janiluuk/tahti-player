import { expect, test } from '@playwright/test';

import { acknowledgeGuidelines } from './helpers/auth';

test('anonymous: queues without playing then opens Show queue', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/u/northern-lights');
  await acknowledgeGuidelines(page);
  const row = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Archive Session 02' }) })
    .first();
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /^Queue / }).click();
  await expect(row.getByRole('button', { name: /^In queue/ })).toBeDisabled();

  await page.goto('/t/demo-archive-1');
  await page
    .getByRole('main')
    .getByRole('button', { name: 'Play Midnight Broadcast', exact: true })
    .first()
    .click();
  await expect(page.getByTestId('now-playing-title')).toBeVisible();
  await page.getByRole('button', { name: /Show queue/i }).click();
  await expect(page.getByTestId('signed-out-queue-popover')).toBeVisible();
  await expect(
    page
      .getByTestId('signed-out-queue-popover')
      .getByText('Archive Session 02')
      .first(),
  ).toBeVisible();
});
