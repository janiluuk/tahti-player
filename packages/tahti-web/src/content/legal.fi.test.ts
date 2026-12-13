import { describe, expect, it } from 'vitest';

import { getLegalPage, LEGAL_PAGES } from './legal';

describe('Finnish info pages', () => {
  it('translate every section of every page', () => {
    for (const page of LEGAL_PAGES) {
      const fi = getLegalPage(page.slug, 'fi');
      expect(fi?.title).not.toBe(page.title);
      expect(fi?.sections).toHaveLength(page.sections.length);
      fi?.sections.forEach((section, index) => {
        expect(section.paragraphs).toHaveLength(
          page.sections[index]!.paragraphs.length,
        );
      });
      expect(fi?.productionPath).toBe(page.productionPath);
    }
  });

  it('keeps English by default', () => {
    expect(getLegalPage('about')?.title).toBe('About Tahti');
  });
});
