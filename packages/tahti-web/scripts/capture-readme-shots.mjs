// Captures the README screenshots from the e2e-mock build, in dark and light.
//   pnpm build:e2e-mock && npx vite preview --mode e2e-mock --port 5310 --strictPort
//   README_SHOTS_BASE_URL=http://localhost:5310 node scripts/capture-readme-shots.mjs
// README_SHOTS_ONLY=events,groups captures just those shots.
import { mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { chromium } from '@playwright/test';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, '../../../docs/screenshots/readme');
mkdirSync(outDir, { recursive: true });

const BASE = process.env.README_SHOTS_BASE_URL || 'http://localhost:5310';
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const shots = [
  { name: 'listen-home', path: '/', as: 'listener' },
  { name: 'channel', path: '/u/northern-lights', as: null },
  { name: 'radio', path: '/radio', as: null },
  { name: 'discover', path: '/discover', as: 'listener' },
  { name: 'release', path: '/r/night-drive', as: null },
  { name: 'library', path: '/library', as: 'listener' },
  { name: 'studio-home', path: '/studio', as: 'artist' },
  { name: 'studio-go-live', path: '/studio/go-live', as: 'artist' },
  { name: 'studio-stats', path: '/studio/stats', as: 'artist' },
  {
    name: 'channel-designer',
    path: '/studio/profile/appearance',
    as: 'artist',
  },
  { name: 'governance', path: '/governance', as: 'listener' },
  { name: 'events', path: '/discover?tab=events', as: 'listener' },
  { name: 'parties', path: '/discover?tab=parties', as: 'listener' },
  { name: 'groups', path: '/discover?tab=groups', as: 'listener' },
  { name: 'phone-listen', path: '/', as: 'listener', viewport: PHONE },
  {
    name: 'phone-channel',
    path: '/u/northern-lights',
    as: null,
    viewport: PHONE,
  },
];

const accounts = {
  listener: 'listener@tahti.live',
  artist: 'artist@tahti.live',
};

async function signIn(page, email) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('demo-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: /^Signed in as/ }).waitFor();
  await page.evaluate(() => {
    const raw = localStorage.getItem('tahti-web-auth');
    const userId = raw ? JSON.parse(raw)?.state?.user?.id : null;
    if (typeof userId === 'string') {
      localStorage.setItem(`tahti-web-onboarded:${userId}`, '1');
    }
    localStorage.setItem(
      'tahti-web-mock-notifications-dismissed',
      JSON.stringify(['notification-mock-sticky-policy']),
    );
    localStorage.setItem('tahti-guidelines-acknowledged', '1');
  });
}

const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
});

const only = process.env.README_SHOTS_ONLY?.split(',');

for (const scheme of ['dark', 'light']) {
  for (const shot of shots) {
    if (only && !only.includes(shot.name)) {
      continue;
    }
    const context = await browser.newContext({
      viewport: shot.viewport ?? DESKTOP,
      deviceScaleFactor: shot.viewport ? 2 : 1,
      colorScheme: scheme,
      isMobile: Boolean(shot.viewport),
      hasTouch: Boolean(shot.viewport),
    });
    // The app picks light or dark from its own saved setting, not from
    // prefers-color-scheme, so seed that setting before the first load.
    await context.addInitScript((mode) => {
      if (!localStorage.getItem('tahti-web-theme')) {
        localStorage.setItem(
          'tahti-web-theme',
          JSON.stringify({ state: { colorMode: mode }, version: 0 }),
        );
      }
    }, scheme);
    const page = await context.newPage();
    if (shot.as) {
      await signIn(page, accounts[shot.as]);
    }
    await page.goto(`${BASE}${shot.path}`, { waitUntil: 'networkidle' });
    await page
      .getByRole('heading')
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 15000 })
      .catch(() => undefined);
    await page.waitForTimeout(1500);
    const suffix = scheme === 'light' ? '--light' : '';
    const file = join(outDir, `${shot.name}${suffix}.png`);
    await page.screenshot({ path: file });
    console.log(`✓ ${shot.name}${suffix}`);
    await context.close();
  }
}

await browser.close();
