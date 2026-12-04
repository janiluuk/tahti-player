import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { buildAtlas } from './build-atlas.mjs';

let dir = '';

afterEach(() => {
  if (dir) {
    rmSync(dir, { recursive: true, force: true });
    dir = '';
  }
});

describe('build-atlas.mjs', () => {
  it('writes an empty atlas for a folder with no screenshots', () => {
    dir = mkdtempSync(join(tmpdir(), 'atlas-'));
    const { out, count } = buildAtlas(dir);
    expect(count).toBe(0);
    expect(readFileSync(out, 'utf8')).toContain('No PNGs here yet');
  });

  it('groups PNGs by their top-level folder', () => {
    dir = mkdtempSync(join(tmpdir(), 'atlas-'));
    mkdirSync(join(dir, 'artist'));
    mkdirSync(join(dir, 'admin'));
    writeFileSync(join(dir, 'artist', '01-studio.png'), '');
    writeFileSync(join(dir, 'admin', '01-overview.png'), '');
    const { out, count } = buildAtlas(dir);
    const html = readFileSync(out, 'utf8');
    expect(count).toBe(2);
    expect(html).toContain('<h2>artist (1)</h2>');
    expect(html).toContain('<h2>admin (1)</h2>');
    expect(html).toContain('<figure>');
    expect(html).toContain('artist/01-studio.png');
  });
});
