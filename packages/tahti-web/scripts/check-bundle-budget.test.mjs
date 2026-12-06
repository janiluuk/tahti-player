import { describe, expect, it } from 'vitest';

import {
  DEFAULT_BUDGET_KB,
  initialChunkKeys,
  lazyMotionChunkKey,
} from './check-bundle-budget.mjs';

describe('check-bundle-budget', () => {
  it('counts the entry, its boot-time dynamic imports and their static imports', () => {
    const manifest = {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_preload.js'],
        dynamicImports: ['src/TahtiApp.tsx'],
      },
      '_preload.js': { file: 'assets/preload.js' },
      'src/TahtiApp.tsx': {
        file: 'assets/TahtiApp.js',
        imports: ['_react.js'],
        dynamicImports: ['src/views/AdminView.tsx'],
      },
      '_react.js': { file: 'assets/react.js', imports: ['_preload.js'] },
      'src/views/AdminView.tsx': { file: 'assets/AdminView.js' },
    };
    expect(initialChunkKeys(manifest).sort()).toEqual([
      '_preload.js',
      '_react.js',
      'index.html',
      'src/TahtiApp.tsx',
    ]);
  });

  it('refuses a manifest without the HTML entry', () => {
    expect(() => initialChunkKeys({})).toThrow(/index.html/);
  });

  it('finds the async LazyMotion domMax chunk by name or path', () => {
    expect(
      lazyMotionChunkKey({
        '../ui/src/components/MotionProvider/domMaxFeatures.ts': {
          file: 'assets/domMaxFeatures-abc.js',
          name: 'domMaxFeatures',
          src: '../ui/src/components/MotionProvider/domMaxFeatures.ts',
        },
      }),
    ).toBe('../ui/src/components/MotionProvider/domMaxFeatures.ts');
    expect(lazyMotionChunkKey({ 'src/TahtiApp.tsx': { file: 'a.js' } })).toBe(
      null,
    );
  });

  it('keeps the gzip budget slightly above the measured initial total', () => {
    expect(DEFAULT_BUDGET_KB).toBeGreaterThan(520);
    expect(DEFAULT_BUDGET_KB).toBeLessThanOrEqual(540);
  });
});
