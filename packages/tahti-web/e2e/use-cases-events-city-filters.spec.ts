import { expect, test } from '@playwright/test';

test('Discover → Events filters by who posted it, city, and calendar view', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-09-10T12:00:00Z'));
  await page.goto('/discover?tab=events');

  const panel = page.getByTestId('discover-events');
  const filters = panel.getByTestId('discover-events-filters');
  await expect(filters).toBeVisible();
  await expect(panel.getByTestId('discover-event-card').first()).toBeVisible();

  await filters.getByTestId('discover-events-more-filters').click();
  const extras = filters.getByTestId('discover-events-extra-filters');
  await expect(extras).toBeVisible();

  const hosted = extras.getByRole('radiogroup', { name: 'Who posted it' });
  await hosted.getByRole('radio', { name: 'Tahti artists' }).click();
  await expect(page).toHaveURL(/hosted=artists/);
  await expect(
    panel.getByText('Helsinki Philharmonic: New Year concert'),
  ).toHaveCount(0);
  await expect(panel.getByTestId('discover-event-card').first()).toBeVisible();

  await hosted.getByRole('radio', { name: 'City listings' }).click();
  await expect(page).toHaveURL(/hosted=listings/);
  await expect(
    panel.getByText('Helsinki Philharmonic: New Year concert'),
  ).toBeVisible();
  await expect(panel.getByTestId('discover-event-card')).toHaveCount(1);

  await hosted.getByRole('radio', { name: 'All', exact: true }).click();
  await expect(page).not.toHaveURL(/hosted=/);

  await extras.getByRole('button', { name: 'City' }).click();
  await page.getByRole('option', { name: 'Helsinki' }).click();
  await expect(page).toHaveURL(/city=Helsinki/);
  const cards = panel.getByTestId('discover-event-card');
  await expect(cards.first()).toBeVisible();
  for (const card of await cards.all()) {
    await expect(card).toContainText(/Helsinki|Kaiku|Kuudes|Musiikkitalo/);
  }
  await expect(panel.getByText('Boathouse Sessions')).toHaveCount(0);

  await filters
    .getByRole('radiogroup', { name: 'Events view' })
    .getByRole('radio', { name: 'Calendar' })
    .click();
  await expect(page).toHaveURL(/view=calendar/);
  const calendar = panel.getByTestId('event-calendar');
  await expect(calendar).toBeVisible();
  await expect(panel.getByTestId('discover-event-card')).toHaveCount(0);
  await expect(
    calendar.getByRole('link', { name: 'Album release show' }),
  ).toBeVisible();
});
