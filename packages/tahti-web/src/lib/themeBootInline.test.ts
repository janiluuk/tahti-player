import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  inlineThemeBoot,
  themeBootCspHash,
  themeBootScript,
} from './themeBootInline';

const root = join(__dirname, '../..');
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
const nginxConf = readFileSync(join(root, 'deploy/nginx.conf'), 'utf8');

describe('theme-boot inline', () => {
  it('replaces the blocking external script with the file contents', () => {
    const html = inlineThemeBoot(indexHtml);
    expect(html).not.toContain('src="/theme-boot.js"');
    expect(html).toContain(`<script>${themeBootScript()}</script>`);
  });

  it('keeps the inline script ahead of the app module', () => {
    const html = inlineThemeBoot(indexHtml);
    expect(
      html.indexOf("localStorage.getItem('tahti-web-theme')"),
    ).toBeLessThan(html.indexOf('/src/main.tsx'));
  });

  it('fails the build when index.html lost the script tag', () => {
    expect(() => inlineThemeBoot('<html></html>')).toThrow(/theme-boot/);
  });

  it('is allowed by the sha256 in the nginx CSP (update nginx.conf when theme-boot.js changes)', () => {
    const script = /script-src ([^;]*);/.exec(nginxConf)?.[1] ?? '';
    expect(script.split(' ')).toContain(themeBootCspHash());
  });

  it('hashes the exact text between the script tags', () => {
    expect(themeBootCspHash('x')).toBe(
      "'sha256-LXEWQrcmsEQBYnyp+6wy9chTD7GQPMTbAiWHF5IaSIE='",
    );
  });

  it('does not open script-src to every inline script', () => {
    const script = /script-src ([^;]*);/.exec(nginxConf)?.[1] ?? '';
    expect(script).not.toContain("'unsafe-inline'");
  });
});
