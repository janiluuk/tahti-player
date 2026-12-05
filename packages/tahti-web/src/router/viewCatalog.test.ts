import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { router } from '../router';

const CATALOG_PATH = resolve(__dirname, '../../../../docs/VIEW-CATALOG.md');

const NOT_IN_ROUTER = new Set(['/remote']);

const ROUTE_COLUMNS = new Set(['route', 'path']);

function routeSpansFromCell(cell: string): string[] {
  const spans = [...cell.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
  return spans.filter((span) => span.startsWith('/'));
}

function normalizeCatalogPath(span: string): string {
  const bare = span
    .split(/[?#\s]/)[0]
    .replace(/\*$/, '')
    .replace(/:([A-Za-z]\w*)/g, '$$$1');
  return bare.length > 1 ? bare.replace(/\/+$/, '') : bare;
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());
}

function catalogRoutes(markdown: string): Map<string, number> {
  const routes = new Map<string, number>();
  const lines = markdown.split('\n');
  let routeColumn = -1;
  lines.forEach((line, index) => {
    if (!line.trim().startsWith('|')) {
      routeColumn = -1;
      return;
    }
    const cells = splitRow(line);
    if (cells.every((cell) => /^:?-+:?$/.test(cell))) {
      return;
    }
    const headerIndex = cells.findIndex((cell) =>
      ROUTE_COLUMNS.has(cell.toLowerCase()),
    );
    if (headerIndex >= 0) {
      routeColumn = headerIndex;
      return;
    }
    if (routeColumn < 0 || routeColumn >= cells.length) {
      return;
    }
    for (const span of routeSpansFromCell(cells[routeColumn])) {
      const path = normalizeCatalogPath(span);
      if (path && !routes.has(path)) {
        routes.set(path, index + 1);
      }
    }
  });
  return routes;
}

const catalog = catalogRoutes(readFileSync(CATALOG_PATH, 'utf8'));
const routerPaths = new Set(Object.keys(router.routesByPath));

const ROOT_SPLAT = '/$';

function patternFor(routerPath: string): RegExp {
  const source = routerPath
    .split('/')
    .map((segment) => {
      if (segment === '$') {
        return '(?:/.*)?';
      }
      if (segment.startsWith('$')) {
        return '/[^/]+';
      }
      return segment
        ? `/${segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`
        : '';
    })
    .join('');
  return new RegExp(`^${source || '/'}$`);
}

const routerPatterns = [...routerPaths]
  .filter((path) => path !== ROOT_SPLAT)
  .map(patternFor);

function existsInRouter(path: string): boolean {
  return (
    routerPaths.has(path) ||
    routerPatterns.some((pattern) => pattern.test(path))
  );
}

const UNCATALOGUED = new Set<string>([
  '/account',
  '/admin/beta',
  '/admin/community',
  '/admin/content-reports',
  '/admin/disco-widgets',
  '/admin/feature-requests',
  '/admin/files',
  '/admin/orphan-pages/$tab',
  '/admin/radio-station-suggestions',
  '/admin/radio-submissions',
  '/admin/support',
  '/apply',
  '/c/$slug',
  '/chat/$slug',
  '/embed/u/$username/c/$slug',
  '/events',
  '/help/$slug',
  '/help/governance',
  '/listen',
  '/listen/feed',
  '/signup',
  '/sources',
  '/sources/$id',
  '/studio/archive/$id',
  '/studio/archive/$id/editor',
  '/studio/events',
  '/studio/events/$eventId/edit',
  '/studio/governance',
  '/studio/info',
  '/studio/insights',
  '/studio/listening-parties',
  '/studio/moderation',
  '/studio/shows/episodes/$episodeId',
  '/studio/venues',
  '/themes',
  '/u/$username/subscribe',
  '/venues',
]);

function coveredByCatalog(routerPath: string): boolean {
  const pattern = patternFor(routerPath);
  return [...catalog.keys()].some(
    (path) => path === routerPath || pattern.test(path),
  );
}

describe('docs/VIEW-CATALOG.md', () => {
  it('lists routes', () => {
    expect(catalog.size).toBeGreaterThan(100);
  });

  it('only lists routes that exist in the router', () => {
    const missing = [...catalog.entries()]
      .filter(([path]) => !NOT_IN_ROUTER.has(path) && !existsInRouter(path))
      .map(([path, line]) => `${path} (VIEW-CATALOG.md:${line})`);
    expect(missing).toEqual([]);
  });

  it('does not keep exclusions for routes that now exist in the router', () => {
    const stale = [...NOT_IN_ROUTER].filter((path) => routerPaths.has(path));
    expect(stale).toEqual([]);
  });

  it('lists every router path or names it as uncatalogued here', () => {
    const missing = [...routerPaths]
      .filter(
        (path) =>
          path !== ROOT_SPLAT &&
          !UNCATALOGUED.has(path) &&
          !coveredByCatalog(path),
      )
      .sort();
    expect(missing).toEqual([]);
  });

  it('does not keep uncatalogued entries that are catalogued or gone', () => {
    const stale = [...UNCATALOGUED].filter(
      (path) => !routerPaths.has(path) || coveredByCatalog(path),
    );
    expect(stale).toEqual([]);
  });
});
