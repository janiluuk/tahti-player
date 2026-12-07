#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const pkg = path.resolve(here, '..');
const base = (process.argv[2] ?? 'http://127.0.0.1:5519').replace(/\/$/, '');
const outDir = path.join(pkg, 'public', 'help-screens');
const mapFile = path.join(pkg, 'src', 'content', 'helpScreens.ts');

const source = fs.readFileSync(mapFile, 'utf8');
const screens = {};
for (const match of source.matchAll(/'?([a-z-]+)'?: \[([^\]]*)\]/g)) {
  screens[match[1]] = [...match[2].matchAll(/path: '([^']+)'/g)].map(
    (m) => m[1],
  );
}

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  reducedMotion: 'reduce',
});
const page = await context.newPage();
await page.goto(`${base}/login`);
await page.getByLabel(/email/i).first().fill('demo@tahti.live');
await page
  .getByLabel(/password/i)
  .first()
  .fill('demo');
await page.keyboard.press('Enter');
await page.waitForTimeout(2500);
async function becomeBoard() {
  await page.evaluate(() => {
    const raw = localStorage.getItem('tahti-web-auth');
    if (!raw) {
      return;
    }
    const auth = JSON.parse(raw);
    auth.state.user.role = 'BOARD';
    auth.state.user.roles = ['BOARD', 'ARTIST'];
    auth.state.user.isBoard = true;
    localStorage.setItem('tahti-web-auth', JSON.stringify(auth));
  });
}

let board = false;
const problems = [];
const ordered = Object.entries(screens).sort(
  ([, a], [, b]) =>
    Number(a.some((r) => r.startsWith('/admin'))) -
    Number(b.some((r) => r.startsWith('/admin'))),
);
for (const [slug, paths] of ordered) {
  for (const [index, route] of paths.entries()) {
    if (route.startsWith('/admin') && !board) {
      await becomeBoard();
      board = true;
    }
    await page.goto(`${base}${route}`);
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(1500);
    await page.addStyleTag({
      content: '[data-sonner-toaster]{display:none!important}',
    });
    const finalPath = new URL(page.url()).pathname;
    if (!finalPath.startsWith(route.split('?')[0])) {
      problems.push(`${slug} ${route} → ${finalPath}`);
    }
    const file = path.join(outDir, `${slug}-${index + 1}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 62 });
    console.log(
      `${slug}-${index + 1}.jpg  ${route}  ${Math.round(fs.statSync(file).size / 1024)} KB`,
    );
  }
}
await browser.close();

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(
  mapFile,
  source.replace(
    /HELP_SCREENS_CAPTURED_AT = '[^']+'/,
    `HELP_SCREENS_CAPTURED_AT = '${today}'`,
  ),
);
if (problems.length > 0) {
  console.error(`Redirected (check the map):\n  ${problems.join('\n  ')}`);
  process.exitCode = 1;
}
