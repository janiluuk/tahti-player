import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { router } from '../router';
import { HELP_ARTICLES } from './help';
import { HELP_SCREENS, helpScreenImage } from './helpScreens';

const publicDir = path.resolve(__dirname, '../../public');

describe('help screenshots', () => {
  it('maps only real help articles to real pages, each with a screenshot', () => {
    const slugs = new Set(HELP_ARTICLES.map((article) => article.slug));
    const routes = new Set(
      Object.keys(router.routesByPath).map((route) =>
        route === '/' ? '/' : route.replace(/\/$/, ''),
      ),
    );
    for (const [slug, screens] of Object.entries(HELP_SCREENS)) {
      expect(slugs.has(slug), slug).toBe(true);
      const sectionCount =
        HELP_ARTICLES.find((article) => article.slug === slug)?.sections
          .length ?? 0;
      screens.forEach((screen, index) => {
        const pathname = screen.path.split('?')[0]!;
        const known =
          routes.has(pathname) ||
          (pathname.startsWith('/settings/') &&
            routes.has('/settings/$section'));
        expect(known, `${slug} ${screen.path}`).toBe(true);
        expect(
          screen.section >= 0 && screen.section < sectionCount,
          `${slug} ${screen.path} section ${screen.section}`,
        ).toBe(true);
        expect(
          fs.existsSync(path.join(publicDir, helpScreenImage(slug, index))),
          `${slug} screenshot ${index + 1}`,
        ).toBe(true);
      });
    }
  });
});
