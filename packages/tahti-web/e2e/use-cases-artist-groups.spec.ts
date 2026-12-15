import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signIn } from './helpers/auth';

// The mock keeps groups in memory, so each journey moves through in-app links
// after its first page load; a `page.goto` would reset the group state.

function panel(page: Page, title: string) {
  return page
    .getByRole('main')
    .locator('section')
    .filter({ has: page.getByRole('heading', { level: 2, name: title }) });
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await acknowledgeGuidelines(page);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
});

test('artist: joins an open group and starts a Jam on its collective playlist', async ({
  page,
}) => {
  await open(page, '/groups');
  await page.getByRole('link', { name: 'Ambient Lab', exact: true }).click();
  const main = page.getByRole('main');
  await expect(
    main.getByRole('heading', { level: 1, name: 'Ambient Lab' }),
  ).toBeVisible();

  await main.getByRole('button', { name: 'Join group' }).click();
  await expect(page.getByText('You joined')).toBeVisible();
  await expect(main.getByRole('button', { name: 'Leave group' })).toBeVisible();
  await expect(main.getByText(/You are member/)).toBeVisible();
  await expect(
    main
      .getByRole('list', { name: 'Members' })
      .getByRole('link', { name: 'Demo Artist' }),
  ).toBeVisible();

  await main.getByRole('button', { name: 'Listen together' }).click();
  await expect(page).toHaveURL(/\/jam\/[A-Z0-9]+/);
  await expect(
    page
      .getByRole('main')
      .getByRole('heading', { level: 1, name: 'Tahti Jam' }),
  ).toBeVisible();
});

test('artist: asks to join a group that reviews requests', async ({ page }) => {
  await open(page, '/groups');
  await page
    .getByRole('link', { name: 'Live Electronics', exact: true })
    .click();
  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Request to join' }).click();
  await expect(
    page.getByText('Request sent to the group admins'),
  ).toBeVisible();
  await expect(main.getByText('Request pending')).toBeVisible();
  await expect(
    main.getByRole('button', { name: 'Request to join' }),
  ).toHaveCount(0);
});

test('artist: submits a sound to a group that approves sounds first', async ({
  page,
}) => {
  await open(page, '/studio/sounds/arch-mock-2');
  await page.getByRole('tab', { name: 'Playlists' }).click();
  await page.getByTestId('sound-playlists-groups-open').click();
  const finland = page.getByRole('button', { name: /Finland DJ's/ });
  await expect(finland).toHaveAttribute('aria-pressed', 'false');
  await finland.click();
  await expect(page.getByText('Submitted for approval')).toBeVisible();
  await expect(finland).toContainText('Pending approval');
  await expect(finland).toHaveAttribute('aria-pressed', 'false');
});

test('group owner: approves a join request and a sound submission', async ({
  page,
}) => {
  await open(page, '/studio/groups');
  await page
    .getByRole('link', { name: 'Open Trance Mixes and DJ Sets' })
    .click();
  const main = page.getByRole('main');

  const requests = panel(page, 'Join requests');
  await expect(requests.getByRole('link', { name: 'Nova' })).toBeVisible();
  await requests.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('Nova joined')).toBeVisible();
  await expect(requests.getByText('No pending requests')).toBeVisible();

  const submissions = panel(page, 'Sound submissions');
  await expect(
    submissions.getByRole('link', { name: 'Sunrise Arp' }),
  ).toBeVisible();
  await expect(submissions.getByText('by Luna')).toBeVisible();
  await submissions.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('Added to the playlist')).toBeVisible();
  await expect(submissions.getByText('No pending submissions')).toBeVisible();

  await main.getByRole('link', { name: 'Public page' }).click();
  const members = page.getByRole('main').getByRole('list', { name: 'Members' });
  await expect(members.getByRole('link', { name: 'Nova' })).toBeVisible();
  await expect(page.getByRole('main').getByText(/49 sounds/)).toBeVisible();
});
