import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signIn, signInAsBoard } from './helpers/auth';

async function open(page: Page, path: string) {
  await page.goto(path);
  await acknowledgeGuidelines(page);
}

test('artist: sees the seed appeal and files another on Studio Appeals', async ({
  page,
}) => {
  await signIn(page);
  await open(page, '/studio/appeals');

  await expect(
    page.getByRole('heading', { name: 'Appeals', exact: true }),
  ).toBeVisible();
  const seed = page.getByTestId('my-appeal').filter({
    hasText: 'Downloads at suspiciously even intervals',
  });
  await expect(seed).toBeVisible();
  await expect(seed.getByText('Waiting')).toBeVisible();
  await expect(
    seed.getByText(
      'A radio show played the track and asked people to download it.',
    ),
  ).toBeVisible();

  await page.getByRole('button', { name: /Which flag/ }).click();
  await page
    .getByRole('option', { name: 'Many new accounts downloading at once' })
    .click();
  const send = page.getByRole('button', { name: 'Send appeal' });
  await expect(send).toBeDisabled();
  await page
    .getByLabel('What happened')
    .fill('A festival booth scanned downloads onto shared tablets.');
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByTestId('appeal-sent')).toBeVisible();
  await expect(
    page.getByTestId('my-appeal').filter({
      hasText: 'Many new accounts downloading at once',
    }),
  ).toBeVisible();
});

test('admin: Inbox Appeals lists the seed appeal and can start review', async ({
  page,
}) => {
  await signInAsBoard(page);
  await open(page, '/admin/moderation/appeals');

  const queues = page.getByRole('radiogroup', { name: 'Inbox queues' });
  await expect(queues.getByRole('radio', { name: /^Appeals/ })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  const row = page.getByTestId('admin-appeal').filter({
    hasText: 'even intervals',
  });
  await expect(row).toBeVisible();
  await expect(row.getByText('Demo Artist')).toBeVisible();
  await expect(
    row.getByText(
      'A radio show played the track and asked people to download it.',
    ),
  ).toBeVisible();

  await row.getByRole('button', { name: 'Start review' }).click();
  await expect(page.getByTestId('admin-appeal')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Under review' }).click();
  const reviewing = page.getByTestId('admin-appeal').filter({
    hasText: 'even intervals',
  });
  await expect(reviewing).toBeVisible();
  await expect(reviewing.getByRole('button', { name: 'Uphold' })).toBeVisible();
});
