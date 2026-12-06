import { expect, test, type Page } from '@playwright/test';

import { acknowledgeGuidelines, signIn } from './helpers/auth';
import { waitForE2eHooks } from './helpers/e2eHooks';

async function clearListenAddons(page: Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.removeItem('tahti-web-listener-widgets');
  });
}

async function openSoundcloudPick(page: Page) {
  await page.getByRole('button', { name: 'Add widget to Listen' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByTestId('add-listen-widget-service-soundcloud').click();
  return dialog;
}

test('signed-out listeners can paste a SoundCloud link and are offered sign-in', async ({
  page,
}) => {
  await page.goto('/');
  await clearListenAddons(page);
  await page.reload();
  const dialog = await openSoundcloudPick(page);
  await expect(dialog.getByTestId('add-listen-widget-signin')).toContainText(
    'Paste a SoundCloud link below, or sign in to pick from your own playlists.',
  );
  await dialog
    .getByLabel('Playlist link')
    .fill('https://soundcloud.com/aino/sets/night-drive');
  await dialog.getByTestId('add-listen-widget-submit').click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole('main').locator('[data-widget-type="soundcloud"]'),
  ).toBeVisible();
});

test('a connected account with no playlists opens paste instead', async ({
  page,
}) => {
  await signIn(page);
  await clearListenAddons(page);
  await page.goto('/');
  await acknowledgeGuidelines(page);
  await waitForE2eHooks(page);
  await page.evaluate(() => {
    window.__tahtiE2e?.setMockOauthConnected('soundcloud', true);
    window.__tahtiE2e?.setMockEmptyListenPlaylists(true);
  });
  const dialog = await openSoundcloudPick(page);
  await expect(dialog.getByTestId('add-listen-widget-empty')).toContainText(
    'No playlists found on your SoundCloud account. Paste a link below instead.',
  );
  await expect(dialog.getByLabel('Playlist link')).toBeVisible();
});

test('a failed Spotify connect return reopens the picker with the reason', async ({
  page,
}) => {
  await page.goto('/?spotify=error');
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('heading', {
      name: 'Add a playlist or artist from Spotify',
    }),
  ).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText(
    "Couldn't connect Spotify. Try again, or paste a link below.",
  );
  await expect(page).toHaveURL(/\/$/);
});

test('listenConnectReturn sends a SoundCloud OAuth callback back to Listen', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    sessionStorage.setItem('tahti-web-listen-connect-return', 'soundcloud');
  });
  await page.goto('/dashboard/upload/import/soundcloud?sc=error');
  await expect(page).toHaveURL(/\/(\?sc=error)?$/);
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('heading', { name: /SoundCloud/i }),
  ).toBeVisible();
  await expect(dialog.getByRole('alert')).toContainText(
    "Couldn't connect SoundCloud. Try again, or paste a link below.",
  );
});
