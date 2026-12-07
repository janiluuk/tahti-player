import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  collectKeys,
  findDynamicPrefixes,
  findStudioKeyUsesOutsideStudio,
  findUnusedWebKeys,
  listStudioKeyUsesOutsideStudio,
  reportUnusedWebKeys,
  STUDIO_SURFACE_FILES,
} from '../scripts/unusedWebKeys.mjs';

describe('findUnusedWebKeys', () => {
  it('flags keys no source mentions', () => {
    const source = `t('nav.listen'); i18n.t('web:seo.title');`;
    expect(
      findUnusedWebKeys({
        keys: ['nav.listen', 'seo.title', 'nav.gone'],
        source,
        allowlist: [],
      }),
    ).toEqual(['nav.gone']);
  });

  it('treats plural variants as used when the base key is', () => {
    expect(
      findUnusedWebKeys({
        keys: ['library.plays_one', 'library.plays_other'],
        source: `t('library.plays', { count })`,
        allowlist: [],
      }),
    ).toEqual([]);
  });

  it('does not match a key that is only a prefix of a used key', () => {
    expect(
      findUnusedWebKeys({
        keys: ['studio.title', 'studio.titleLong'],
        source: `t('studio.titleLong')`,
        allowlist: [],
      }),
    ).toEqual(['studio.title']);
  });

  it('keeps keys built from template literals and allowlisted prefixes', () => {
    const source = 't(`sortSounds.mode.${mode}`); t(`library.tab${name}`);';
    expect(
      findUnusedWebKeys({
        keys: [
          'sortSounds.mode.newest',
          'library.tabSounds',
          'adminPages.users',
          'other.key',
        ],
        source,
        allowlist: ['adminPages.'],
      }),
    ).toEqual(['other.key']);
  });

  it('reads template-literal prefixes, with or without the web: namespace', () => {
    expect(findDynamicPrefixes('t(`a.b.${x}`); i18n.t(`web:c.d${y}`)')).toEqual(
      ['a.b.', 'c.d'],
    );
  });

  it('flattens nested catalogs to dotted keys', () => {
    expect(collectKeys({ a: { b: 'x', c: { d: 'y' } } })).toEqual([
      'a.b',
      'a.c.d',
    ]);
  });
});

describe('studio namespace guards', () => {
  const studioView = 'packages/tahti-web/src/views/studio/StudioHomeView.tsx';

  it('reads studio: prefixed keys as references', () => {
    expect(
      findUnusedWebKeys({
        keys: ['studioHub.recentActivity', 'studioHub.gone'],
        source: `t('studio:studioHub.recentActivity')`,
        allowlist: [],
      }),
    ).toEqual(['studioHub.gone']);
    expect(findDynamicPrefixes('t(`studio:goLive.step${n}`)')).toEqual([
      'goLive.step',
    ]);
  });

  it('flags studio: keys used outside the Studio source dirs', () => {
    expect(
      findStudioKeyUsesOutsideStudio({
        [studioView]: `t('studio:studioHub.recentActivity')`,
        'packages/tahti-web/src/api/studio/studio-sounds.ts': `i18n.t('studio:apiErrors.x')`,
        'packages/tahti-web/src/components/Nav.tsx': `t('studio:studioHub.recentActivity')`,
        'packages/tahti-web/src/components/Nav.test.tsx': `t('studio:studioHub.recentActivity')`,
        'packages/tahti-web/src/components/Other.tsx': `t('web:nav.listen')`,
      }),
    ).toEqual(['packages/tahti-web/src/components/Nav.tsx']);
  });

  it('keeps studio: keys inside the Studio source dirs, whose routes load the namespace', () => {
    const repoRoot = join(__dirname, '../../..');
    expect(listStudioKeyUsesOutsideStudio(repoRoot)).toEqual([]);
  });

  it('lists only files that exist and still use studio: keys', () => {
    const repoRoot = join(__dirname, '../../..');
    const stale = [...STUDIO_SURFACE_FILES].filter((path) => {
      try {
        return !/['"`]studio:[A-Za-z0-9_]+\./.test(
          readFileSync(join(repoRoot, path), 'utf8'),
        );
      } catch {
        return true;
      }
    });
    expect(stale).toEqual([]);
  });

  it('leaves no studio.* key without a reference', () => {
    const repoRoot = join(__dirname, '../../..');
    expect(
      reportUnusedWebKeys(repoRoot).filter((key) => key.startsWith('studio.')),
    ).toEqual([]);
  });
});
