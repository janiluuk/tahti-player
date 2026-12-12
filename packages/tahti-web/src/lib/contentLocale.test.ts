import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLanguageStore } from '../stores/languageStore';
import { contentLocaleOf, setContentLocale } from './contentLocale';

describe('contentLocale', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('contentLocaleOf', () => {
    it('returns fi for Finnish language tags regardless of case', () => {
      expect(contentLocaleOf('fi')).toBe('fi');
      expect(contentLocaleOf('fi_FI')).toBe('fi');
      expect(contentLocaleOf('FI-fi')).toBe('fi');
    });

    it('returns en for English, other languages, and undefined', () => {
      expect(contentLocaleOf('en')).toBe('en');
      expect(contentLocaleOf('en_US')).toBe('en');
      expect(contentLocaleOf('sv_SE')).toBe('en');
      expect(contentLocaleOf(undefined)).toBe('en');
      expect(contentLocaleOf('')).toBe('en');
    });
  });

  describe('setContentLocale', () => {
    it('delegates to languageStore with fi_FI or en_US', async () => {
      const setChoice = vi.fn().mockResolvedValue(undefined);
      vi.spyOn(useLanguageStore, 'getState').mockReturnValue({
        ...useLanguageStore.getState(),
        setChoice,
      });

      await setContentLocale('fi');
      expect(setChoice).toHaveBeenCalledWith('fi_FI');

      await setContentLocale('en');
      expect(setChoice).toHaveBeenCalledWith('en_US');
    });
  });
});
