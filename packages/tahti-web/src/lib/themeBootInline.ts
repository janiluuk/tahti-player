import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOOT_SCRIPT_TAG = '<script src="/theme-boot.js"></script>';

export function themeBootScript(root = join(__dirname, '../..')): string {
  return readFileSync(join(root, 'public/theme-boot.js'), 'utf8');
}

export function themeBootCspHash(script = themeBootScript()): string {
  return `'sha256-${createHash('sha256').update(script, 'utf8').digest('base64')}'`;
}

export function inlineThemeBoot(html: string, script = themeBootScript()) {
  if (!html.includes(BOOT_SCRIPT_TAG)) {
    throw new Error(`index.html has no ${BOOT_SCRIPT_TAG} to inline`);
  }
  return html.replace(BOOT_SCRIPT_TAG, () => `<script>${script}</script>`);
}
