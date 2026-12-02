import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signInAsListener } from './helpers/auth';

async function openStats(page: Page) {
  await page.goto('/library/history');
  await acknowledgeGuidelines(page);
  const stats = page.getByRole('region', { name: 'Across your devices' });
  await expect(stats.getByText('Time listened')).toBeVisible();
  return stats;
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAsListener(page);
});

test('listener: listening stats switch period and open a top track', async ({
  page,
}) => {
  const stats = await openStats(page);
  const period = stats.getByRole('radiogroup', { name: 'Period' });
  await expect(period.getByRole('radio', { name: '30 days' })).toBeChecked();
  await period.getByRole('radio', { name: 'All time' }).click();
  await expect(period.getByRole('radio', { name: 'All time' })).toBeChecked();
  await expect(
    period.getByRole('radio', { name: '30 days' }),
  ).not.toBeChecked();
  await expect(stats.getByText('Listens', { exact: true })).toBeVisible();

  await stats.getByRole('button', { name: /^1 Aurora Drift/ }).click();
  await expect(page).toHaveURL(/\/t\/[^/]+$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Aurora Drift' }),
  ).toBeVisible();
});

test('listener: a top artist in listening stats opens the artist page', async ({
  page,
}) => {
  const stats = await openStats(page);
  await stats.getByRole('button', { name: /^1 Kaiku Collective/ }).click();
  await expect(page).toHaveURL(/\/u\/kaiku-collective/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Kaiku Collective' }),
  ).toBeVisible();

  await page.goBack();
  await expect(
    page
      .getByRole('region', { name: 'Across your devices' })
      .getByText('Time listened'),
  ).toBeVisible();
});
