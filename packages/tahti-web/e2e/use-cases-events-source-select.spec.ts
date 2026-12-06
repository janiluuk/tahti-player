import { expect, test } from '@playwright/test';

test('Discover → Events source Select updates the URL', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-09-10T12:00:00Z'));
  await page.goto('/discover?tab=events');

  const filters = page.getByTestId('discover-events-filters');
  await expect(filters).toBeVisible();
  await filters.getByTestId('discover-events-more-filters').click();
  const extras = filters.getByTestId('discover-events-extra-filters');
  await expect(extras).toBeVisible();

  await extras.getByRole('button', { name: 'Calendar source' }).click();
  await page.getByRole('option', { name: /Helsinki/i }).click();
  await expect(page).toHaveURL(/source=linkedevents-helsinki/);
  await expect(page.getByTestId('discover-event-card').first()).toBeVisible();
});
