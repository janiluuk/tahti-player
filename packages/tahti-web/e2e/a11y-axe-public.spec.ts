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

const PUBLIC_PAGES = {
  'artist channel': '/u/northern-lights',
  track: '/t/northern-lights-archive-2',
  release: '/r/dj-moonlight-release-2',
  event: '/events/evt-mock-1',
  party: '/party/lp-mock-scheduled',
  embed: '/embed/r/dj-moonlight-release-2',
  'help hub': '/help',
  'help feedback': '/help/support',
} as const;

const THIRD_PARTY_EMBEDS = ['iframe[title="SoundCloud profile"]'];

for (const [viewportName, viewport] of Object.entries(AXE_VIEWPORTS)) {
  for (const [persona, signInAs] of Object.entries(PERSONAS)) {
    test(`public pages have no serious axe violations (${persona}, ${viewportName})`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(viewport);
      await signInAs(page);
      for (const [pageName, path] of Object.entries(PUBLIC_PAGES)) {
        await test.step(`${pageName} (${path})`, async () => {
          await page.goto(path);
          await settle(page);
          await expectNoSeriousAxeViolations(page, {
            exclude: THIRD_PARTY_EMBEDS,
          });
        });
      }
    });
  }
}
