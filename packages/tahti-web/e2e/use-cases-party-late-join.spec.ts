import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signInAsListener } from './helpers/auth';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAsListener(page);
});

async function open(page: Page, path: string) {
  await page.goto(path);
  await acknowledgeGuidelines(page);
}

function seconds(clock: string): number {
  const [minutes, secs] = clock.replace('-', '').split(':').map(Number);
  return minutes * 60 + secs;
}

test('listener: a scheduled party offers to join at the start', async ({
  page,
}) => {
  await open(page, '/party/lp-mock-scheduled');
  const party = page.getByTestId('listening-party');
  await expect(party).toHaveAttribute('data-state', 'SCHEDULED');
  await expect(
    page.getByRole('button', { name: 'Join at the start' }),
  ).toBeVisible();
  await expect(page.getByText('Starts in')).toBeVisible();
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
});

test('listener: late join on a live party loads the current track at its offset', async ({
  page,
}) => {
  await open(page, '/party/lp-mock-live');
  const party = page.getByTestId('listening-party');
  await expect(party).toHaveAttribute('data-state', 'LIVE');
  await expect(
    party.getByText(/Playing now\s+2\/8\s+·\s+Aurora Drift/),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Join the party' }).click();
  await expect(page.getByText('Listening along')).toBeVisible();
  await expect(page.getByTestId('now-playing-title')).toHaveText(
    'Aurora Drift',
  );

  const elapsed = page
    .getByRole('contentinfo')
    .getByTestId('player-seek-elapsed');
  await expect
    .poll(async () => seconds((await elapsed.textContent()) ?? '0:00'), {
      timeout: 15_000,
    })
    .toBeGreaterThan(20);
  await expect
    .poll(async () => seconds((await elapsed.textContent()) ?? '0:00'))
    .toBeLessThan(180);
});

test('listener: an ended party shows the ended state without a join control', async ({
  page,
}) => {
  await open(page, '/party/lp-mock-ended');
  const party = page.getByTestId('listening-party');
  await expect(party).toHaveAttribute('data-state', 'ENDED');
  await expect(
    page.getByText('This listening party has ended. Thanks for listening.'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Join the party' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Join at the start' }),
  ).toHaveCount(0);
});

test('listener: a canceled party shows the canceled state without a join control', async ({
  page,
}) => {
  await open(page, '/party/lp-mock-canceled');
  const party = page.getByTestId('listening-party');
  await expect(party).toHaveAttribute('data-state', 'CANCELED');
  await expect(
    page.getByText('The artist canceled this listening party.'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Join the party' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Join at the start' }),
  ).toHaveCount(0);
});
