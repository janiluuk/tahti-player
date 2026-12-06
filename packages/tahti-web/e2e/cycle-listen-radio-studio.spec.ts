import { expect, test } from '@playwright/test';

import { signIn } from './helpers/auth';

test('old Radio links land on Listen with the radio on top and the tab kept', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/radio?tab=shows');
  await expect(page).toHaveURL(/:\d+\/\?tab=shows$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Listen' }),
  ).toBeVisible();
  await expect(page.getByTestId('radio-view')).toBeVisible();
  await expect(page.getByTestId('radio-booked-shows')).toBeVisible();
  await expect(
    page.getByRole('tablist', { name: 'Listen sections' }),
  ).toHaveCount(0);
  await expect(
    page
      .getByTestId('sidebar-navigation')
      .getByRole('link', { name: 'Radio', exact: true }),
  ).toHaveCount(0);
});

test('Discover and Library open with their section title above the tabs', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/discover?tab=events');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Discover' }),
  ).toBeVisible();
  await page.goto('/library/playlists');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Library' }),
  ).toBeVisible();
  await expect(page.getByRole('tab', { name: /Playlists/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('the radio widget opens the Tahti Radio calendar, where Only my shows filters the bookings', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/');
  await page
    .getByTestId('radio-view')
    .getByRole('link', { name: /Open channel/ })
    .first()
    .click();
  await expect(page).toHaveURL(/calendar=true/);
  await expect(
    page.getByRole('heading', { name: 'Tahti Radio schedule' }),
  ).toBeVisible();
  const mine = page.getByTestId('radio-calendar-only-mine');
  await expect(mine).toHaveAttribute('aria-pressed', 'false');
  await mine.click();
  await expect(mine).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('heading', { name: 'My channel schedule' }),
  ).toBeVisible();
});

test('Studio Tracks rows: no pill on a public track, Private next to the upload date, length under the genre', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/studio/sounds');
  const publicRow = page
    .getByRole('article')
    .filter({ hasText: 'Northern Lights — Live Set' });
  await expect(publicRow.getByTestId('sound-status-pill')).toHaveCount(0);
  await expect(publicRow.getByTestId('ambient-track-meta-duration')).toHaveText(
    '1:02:00',
  );
  await expect(
    publicRow.getByTestId('ambient-track-row-actions').getByText(/ambient/),
  ).toHaveCount(0);
  const privateRow = page
    .getByRole('article')
    .filter({ hasText: 'Studio sketch A' });
  const actions = privateRow.getByTestId('ambient-track-row-actions');
  await expect(actions.getByText(/^Uploaded /)).toBeVisible();
  await expect(actions.getByTestId('sound-status-pill')).toHaveText('Private');
});

test('the Studio track page shows a Private pill under the title only for a private track', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/studio/sounds/arch-mock-1');
  await expect(
    page.getByRole('heading', { name: 'Northern Lights — Live Set' }),
  ).toBeVisible();
  await expect(page.getByTestId('sound-visibility-chip')).toHaveCount(0);
  await page.goto('/studio/sounds/arch-mock-2');
  await expect(
    page
      .getByTestId('entity-social-header-subtitle')
      .getByTestId('sound-visibility-chip'),
  ).toHaveText('Private');
});
