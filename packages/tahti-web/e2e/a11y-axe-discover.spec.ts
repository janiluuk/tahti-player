import { test } from '@playwright/test';

import { signInAsListener } from './helpers/auth';
import {
  AXE_VIEWPORTS,
  expectNoSeriousAxeViolations,
  settle,
} from './helpers/axe';

const PERSONAS = {
  anonymous: async () => undefined,
  listener: signInAsListener,
} as const;

for (const [viewportName, viewport] of Object.entries(AXE_VIEWPORTS)) {
  for (const [persona, signInAs] of Object.entries(PERSONAS)) {
    test(`discover /discover has no serious axe violations (${persona}, ${viewportName})`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await signInAs(page);
      await page.goto('/discover');
      await settle(page);
      await expectNoSeriousAxeViolations(page);
    });

    test(`discover /discover?tab=events has no serious axe violations (${persona}, ${viewportName})`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await signInAs(page);
      await page.goto('/discover?tab=events');
      await settle(page);
      const more = page.getByTestId('discover-events-more-filters');
      if (await more.isVisible()) {
        await more.click();
        await settle(page);
      }
      await expectNoSeriousAxeViolations(page);
    });
  }
}
