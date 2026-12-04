import { expect, test, type Page } from '@playwright/test';

import {
  acknowledgeGuidelines,
  signIn,
  signInAsBoard,
  signInAsListener,
} from './helpers/auth';
import { collectPageErrors } from './helpers/routeHealth';

const SIDEBAR = '[data-testid="sidebar-navigation"]';
const TOP_NAV = '[data-testid="app-top-nav"]';
const STUDIO_NAV = '[data-testid="studio-navigation"]';
const ADMIN_SHELL = '[data-admin-shell]';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

async function expectListenHome(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('main').first()).toBeVisible();
  await expect(page.locator(SIDEBAR).first()).toBeVisible();
  await expect(page.locator(TOP_NAV).first()).toBeVisible();
  await expect(page.getByRole('heading').first()).toBeVisible();
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
}

async function expectSettingsOpens(page: Page): Promise<void> {
  await page.goto('/settings');
  await expect(page).toHaveURL(/\/settings\/account$/);
  await expect(
    page.getByRole('dialog', { name: 'Settings' }).getByRole('heading', {
      name: /^Account$/,
    }),
  ).toBeVisible();
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
}

test('SPA anonymous: Listen home renders with chrome and no page errors', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await expectListenHome(page);
  await expect(
    page.locator(SIDEBAR).first().getByRole('link', { name: 'Studio' }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('SPA anonymous: Studio shows no Studio chrome and Log in offers providers', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await page.goto('/studio');
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
  await expect(page.locator(STUDIO_NAV)).toHaveCount(0);
  await page.goto('/login');
  await expect(
    page
      .getByRole('dialog')
      .getByRole('button', { name: 'Continue with Google' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('SPA listener: Listen home renders and Settings opens on Account', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await signInAsListener(page);
  await expectListenHome(page);
  await expectSettingsOpens(page);
  expect(errors).toEqual([]);
});

test('SPA listener: Studio is gated and offers becoming an artist', async ({
  page,
}) => {
  await signInAsListener(page);
  await page.goto('/studio');
  await expect(
    page.getByRole('heading', { name: 'Studio is for artists' }),
  ).toBeVisible();
  await expect(page.locator(STUDIO_NAV)).toHaveCount(0);
});

test('SPA artist: Listen home, Settings and Studio home render', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await signIn(page);
  await expectListenHome(page);
  await expectSettingsOpens(page);

  await page.goto('/studio');
  await acknowledgeGuidelines(page);
  await expect(page.locator(STUDIO_NAV).first()).toBeVisible();
  await expect(page.locator(SIDEBAR).first()).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Studio pages' })
      .getByRole('link', { name: 'Home' }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('SPA artist: Studio is not the Admin surface', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Board access required' }),
  ).toBeVisible();
  await expect(page.locator(ADMIN_SHELL)).toHaveCount(0);
});

test('SPA admin: Listen home and Settings render for a board member', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await signInAsBoard(page);
  await expectListenHome(page);
  await expectSettingsOpens(page);
  expect(errors).toEqual([]);
});

test('SPA admin: Admin overview mounts the shell with its sections', async ({
  page,
}) => {
  const errors = collectPageErrors(page);
  await signInAsBoard(page);
  await page.goto('/admin');
  await acknowledgeGuidelines(page);
  await expect(page.locator(ADMIN_SHELL).first()).toBeVisible();
  await expect(page.locator(SIDEBAR).first()).toBeVisible();
  const overview = page
    .getByRole('tablist', { name: 'Admin sections' })
    .getByRole('tab', { name: 'Overview' });
  await expect(overview).toBeVisible();
  await expect(overview).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
  expect(errors).toEqual([]);
});
