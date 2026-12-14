import { expect, test } from '@playwright/test';

import { signIn } from './helpers/auth';
import { settle } from './helpers/axe';

const PHONE_VIEWPORT = { width: 390, height: 844 };

const PUBLIC_ROUTES = ['/', '/discover', '/discover?tab=events', '/schedule'];

const SIGNED_IN_ROUTES = ['/library/favorites', '/studio', '/settings'];

async function assertPhoneHygiene(page: import('@playwright/test').Page) {
  const result = await page.evaluate(() => {
    const docOverflow = Math.max(
      0,
      document.documentElement.scrollWidth - window.innerWidth,
    );
    const mobileNav = document.querySelector(
      '[data-testid="mobile-bottom-nav"]',
    );
    const playerBar = document.querySelector(
      '[data-testid="player-bar"], [data-testid="mobile-mini-player"]',
    );
    const navRect = mobileNav?.getBoundingClientRect() ?? null;
    const playerRect = playerBar?.getBoundingClientRect() ?? null;
    const navOverlap = Boolean(
      navRect &&
      playerRect &&
      navRect.height > 0 &&
      playerRect.height > 0 &&
      playerRect.bottom > navRect.top + 2,
    );
    return {
      docOverflow,
      navOverlap,
      hasH1: Boolean(document.querySelector('h1')),
      hasMain: Boolean(document.querySelector('main, [role="main"]')),
    };
  });

  expect(result.docOverflow).toBeLessThanOrEqual(2);
  expect(result.navOverlap).toBe(false);
  expect(result.hasMain).toBe(true);
  expect(result.hasH1).toBe(true);
}

test('primary public routes stay within phone width without nav overlap', async ({
  page,
}) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  for (const route of PUBLIC_ROUTES) {
    await page.goto(route);
    await settle(page);
    await assertPhoneHygiene(page);
  }
});

test('primary signed-in routes stay within phone width without nav overlap', async ({
  page,
}) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await signIn(page);
  for (const route of SIGNED_IN_ROUTES) {
    await page.goto(route);
    await settle(page);
    await assertPhoneHygiene(page);
  }
});
