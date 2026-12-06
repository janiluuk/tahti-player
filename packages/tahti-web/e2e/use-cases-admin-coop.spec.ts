import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signInAsBoard } from './helpers/auth';

async function open(page: Page, path: string) {
  await page.goto(path);
  await acknowledgeGuidelines(page);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAsBoard(page);
});

test('board: AGM agenda gets a new item and a meeting record is created', async ({
  page,
}) => {
  await open(page, '/admin/governance/agm');
  const main = page.getByRole('main');

  await expect(
    main.getByRole('heading', { level: 1, name: 'AGM' }),
  ).toBeVisible();
  await expect(main.getByText('Adopt updated code of conduct')).toBeVisible();
  await expect(
    main.getByText('Raise fan-sub artist payout share to 92%'),
  ).toBeVisible();

  await main.getByRole('button', { name: 'Add agenda item' }).click();
  const field = main.getByLabel('Agenda item 11');
  await field.fill('Membership fee for 2027');
  await main.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(
    main.getByRole('button', { name: 'Edit item 11: Membership fee for 2027' }),
  ).toBeVisible();
  await main
    .getByRole('button', { name: 'Move up: Membership fee for 2027' })
    .click();
  await expect(
    main.getByRole('button', { name: 'Edit item 10: Membership fee for 2027' }),
  ).toBeVisible();

  await main.getByLabel('Meeting title').fill('Extraordinary general meeting');
  await main.getByRole('button', { name: 'Create meeting' }).click();
  await expect(
    main.getByRole('button', {
      name: 'Edit state of Extraordinary general meeting',
    }),
  ).toBeVisible();
});

test('board: adds a board term and calls an election', async ({ page }) => {
  await open(page, '/admin/governance/board');
  const main = page.getByRole('main');

  await main.getByRole('button', { name: 'Add a board term' }).click();
  await main.getByRole('searchbox', { name: 'Member' }).fill('moon');
  await main
    .getByRole('list', { name: 'Matching members' })
    .getByRole('button', { name: /DJ Moonlight/ })
    .click();
  await main.getByLabel('Term starts').fill('2027-01-01');
  await main.getByRole('button', { name: 'Save term' }).click();
  await expect(
    main.getByRole('button', { name: 'End term early: DJ Moonlight' }),
  ).toBeVisible();

  await main.getByRole('button', { name: 'Call an election' }).click();
  await main.getByLabel('Title', { exact: true }).fill('Auditor for 2027');
  await main.getByLabel('Seats').fill('2');
  await main.getByRole('button', { name: 'Call election' }).click();
  await expect(
    main.getByRole('button', { name: 'Candidates: Auditor for 2027' }),
  ).toBeVisible();
  await expect(main.getByText(/2 seats/).first()).toBeVisible();
});

test('board: Financial retries a failed payout and adds a ledger entry', async ({
  page,
}) => {
  await open(page, '/admin/financial');
  const main = page.getByRole('main');

  await main
    .getByRole('button', { name: 'Retry payout to DJ Moonlight' })
    .click();
  await expect(
    main.getByRole('button', { name: 'Retry payout to DJ Moonlight' }),
  ).toHaveCount(0);
  await expect(main.getByText('Failed', { exact: true })).toHaveCount(0);

  await main.getByRole('button', { name: 'Add entry' }).click();
  const save = main.getByRole('button', { name: 'Save entry' });
  await expect(save).toBeDisabled();
  await main.getByLabel('Amount (€)').fill('250');
  await main.getByLabel('Description').fill('Bandcamp sales — December');
  await save.click();
  await expect(
    main.getByRole('listitem').filter({ hasText: 'Bandcamp sales — December' }),
  ).toContainText(/\+€250[.,]00/);
});
