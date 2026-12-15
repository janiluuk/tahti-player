import { test } from '@playwright/test';

import { signInAsBoard } from './helpers/auth';
import {
  AXE_VIEWPORTS,
  expectNoSeriousAxeViolations,
  settle,
} from './helpers/axe';

const ROUTES = [
  '/admin',
  '/admin/users',
  '/admin/moderation',
  '/admin/governance',
  '/admin/storage',
] as const;

for (const [viewportName, viewport] of Object.entries(AXE_VIEWPORTS)) {
  test(`admin routes have no serious axe violations (${viewportName})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await signInAsBoard(page);
    for (const route of ROUTES) {
      await test.step(route, async () => {
        await page.goto(route);
        await settle(page);
        await expectNoSeriousAxeViolations(page);
      });
    }
  });
}
