import { test } from '@playwright/test';

import { signIn } from './helpers/auth';
import {
  AXE_VIEWPORTS,
  expectNoSeriousAxeViolations,
  settle,
} from './helpers/axe';

const ROUTES = [
  '/library',
  '/library/playlists',
  '/library/favorites',
  '/library/history',
  '/library/following',
] as const;

for (const [viewportName, viewport] of Object.entries(AXE_VIEWPORTS)) {
  test(`library routes have no serious axe violations (${viewportName})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await signIn(page);
    for (const route of ROUTES) {
      await test.step(route, async () => {
        await page.goto(route);
        await settle(page);
        await expectNoSeriousAxeViolations(page);
      });
    }
  });
}
