#!/usr/bin/env node
/**
 * Captures step screenshots of key routes per role on the built e2e-mock SPA
 * and writes an HTML atlas next to them.
 *
 *   pnpm --filter @tahti-player/tahti-web build:e2e-mock
 *   pnpm --filter @tahti-player/tahti-web preview:e2e-mock      # :5196
 *   node scripts/e2e-journeys/capture-spa.mjs [--base <url>] [--out <dir>] [--only <role,...>]
 *
 * Env: PLAYWRIGHT_BASE_URL (default http://localhost:5196),
 * PLAYWRIGHT_CHROMIUM_PATH (default /usr/bin/chromium).
 * Output: test-results/spa-atlas/<role>/NN-<step>.png, manifest.json and
 * atlas.html (gitignored). Roles sign in the way the Playwright specs do.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

import { buildAtlas } from './build-atlas.mjs';

const WEB_DIR = join(dirname(fileURLToPath(import.meta.url)), '../..');

export const ROLES = {
  anonymous: {
    login: null,
    steps: [
      { name: 'listen-home', path: '/' },
      { name: 'discover', path: '/discover' },
      { name: 'login', path: '/login' },
      { name: 'studio-gate', path: '/studio' },
    ],
  },
  listener: {
    login: { email: 'listener@tahti.live' },
    steps: [
      { name: 'listen-home', path: '/' },
      { name: 'library', path: '/library' },
      { name: 'settings-account', path: '/settings/account' },
      { name: 'studio-gate', path: '/studio' },
    ],
  },
  artist: {
    login: { email: 'artist@tahti.live' },
    steps: [
      { name: 'listen-home', path: '/' },
      { name: 'settings-account', path: '/settings/account' },
      { name: 'studio-home', path: '/studio' },
      { name: 'studio-music', path: '/studio/music' },
    ],
  },
  admin: {
    login: { email: 'artist@tahti.live', board: true },
    steps: [
      { name: 'listen-home', path: '/' },
      { name: 'admin-overview', path: '/admin' },
      { name: 'admin-platform', path: '/admin/hubs/platform' },
    ],
  },
};

function parseArgs(argv) {
  const flag = (name) =>
    argv.includes(name) ? argv[argv.indexOf(name) + 1] : null;
  return {
    base:
      flag('--base') ??
      process.env.PLAYWRIGHT_BASE_URL ??
      'http://localhost:5196',
    out: resolve(flag('--out') ?? join(WEB_DIR, 'test-results/spa-atlas')),
    only: flag('--only')?.split(',').filter(Boolean) ?? Object.keys(ROLES),
  };
}

async function signIn(page, { email, board }) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('demo-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: /^Signed in as/ }).waitFor();
  await page.evaluate((promote) => {
    const raw = localStorage.getItem('tahti-web-auth');
    const auth = raw ? JSON.parse(raw) : null;
    const userId = auth?.state?.user?.id;
    if (typeof userId === 'string') {
      localStorage.setItem(`tahti-web-onboarded:${userId}`, '1');
    }
    localStorage.setItem(
      'tahti-web-mock-notifications-dismissed',
      JSON.stringify(['notification-mock-sticky-policy']),
    );
    if (promote && auth) {
      auth.state.user.role = 'BOARD';
      auth.state.user.roles = ['BOARD', 'ARTIST'];
      auth.state.user.isBoard = true;
      localStorage.setItem('tahti-web-auth', JSON.stringify(auth));
    }
  }, Boolean(board));
  if (board) {
    await page.reload();
  }
}

async function captureRole(browser, base, out, role, manifest) {
  const { login, steps } = ROLES[role];
  const context = await browser.newContext({
    baseURL: base,
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  const dir = join(out, role);
  mkdirSync(dir, { recursive: true });
  try {
    if (login) {
      await signIn(page, login);
    }
    let index = 0;
    for (const step of steps) {
      index += 1;
      const file = `${String(index).padStart(2, '0')}-${step.name}.png`;
      const entry = {
        role,
        step: step.name,
        path: step.path,
        file: `${role}/${file}`,
      };
      try {
        await page.goto(step.path, { waitUntil: 'domcontentloaded' });
        await page.getByRole('main').first().waitFor({ timeout: 10_000 });
        await page
          .waitForLoadState('networkidle', { timeout: 5_000 })
          .catch(() => {});
        await page.screenshot({ path: join(dir, file) });
        entry.ok = true;
        console.log(`ok   ${role} ${step.path} -> ${entry.file}`);
      } catch (error) {
        entry.ok = false;
        entry.error = String(error.message ?? error).split('\n')[0];
        console.error(`FAIL ${role} ${step.path}: ${entry.error}`);
      }
      manifest.push(entry);
    }
  } finally {
    await context.close();
  }
}

async function main() {
  const { base, out, only } = parseArgs(process.argv.slice(2));
  const unknown = only.filter((role) => !ROLES[role]);
  if (unknown.length > 0) {
    throw new Error(
      `Unknown role: ${unknown.join(', ')} (try: ${Object.keys(ROLES).join(', ')})`,
    );
  }
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH ?? '/usr/bin/chromium',
  });
  const manifest = [];
  try {
    for (const role of only) {
      await captureRole(browser, base, out, role, manifest);
    }
  } finally {
    await browser.close();
  }
  writeFileSync(
    join(out, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  const { out: atlas, count } = buildAtlas(out);
  console.log(`Atlas: ${atlas} (${count} shots)`);
  if (manifest.some((entry) => !entry.ok)) {
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(error.message ?? error);
    process.exit(1);
  });
}
