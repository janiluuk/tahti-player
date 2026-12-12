import { describe, expect, it } from 'vitest';

import { MAP_CASES } from '../content/mapScreens';
import { mapPageTargetForPath } from './mapPageTarget';

describe('mapPageTargetForPath', () => {
  it('matches an exact documented route', () => {
    const staticCase = MAP_CASES.find((c) => {
      const primary = c.new.route.split(',')[0]?.trim().split(/[\s?]/)[0];
      return Boolean(primary && !primary.includes('$'));
    });
    expect(staticCase).toBeDefined();
    const primary = staticCase!.new.route
      .split(',')[0]!
      .trim()
      .split(/[\s?]/)[0]!;

    const target = mapPageTargetForPath(primary);
    expect(target.kind).toBe('case');
    expect(target.targetId).toBe(staticCase!.id);
    expect(target.title).toBe(staticCase!.title);
    expect(target.mapCase).toBe(staticCase);
  });

  it('matches a dynamic route pattern', () => {
    const dynamicCase = MAP_CASES.find((c) => {
      const primary = c.new.route.split(',')[0]?.trim().split(/[\s?]/)[0];
      return Boolean(primary && primary.includes('$'));
    });
    expect(dynamicCase).toBeDefined();
    const primary = dynamicCase!.new.route
      .split(',')[0]!
      .trim()
      .split(/[\s?]/)[0]!;
    const concrete = primary.replace(/\$[A-Za-z0-9_]+/g, 'sample-slug');

    const target = mapPageTargetForPath(concrete);
    expect(target.kind).toBe('case');
    expect(target.mapCase).toBeDefined();
  });

  it('falls back to a page target for undocumented paths', () => {
    const target = mapPageTargetForPath('/some/undocumented/route');
    expect(target).toEqual({
      kind: 'page',
      targetId: '/some/undocumented/route',
      title: '/some/undocumented/route',
    });
  });
});
