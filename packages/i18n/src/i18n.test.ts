import { afterEach, describe, expect, it } from 'vitest';

import i18n, {
  loadAdminNamespace,
  loadListenNamespace,
  loadStudioNamespace,
} from './i18n';
import { localeLoaders } from './lazyLocales';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './locales';
import admin_en_US from './locales/admin/en_US.json';
import admin_fi_FI from './locales/admin/fi_FI.json';
import fi_FI from './locales/fi_FI.json';
import listen_en_US from './locales/listen/en_US.json';
import listen_fi_FI from './locales/listen/fi_FI.json';
import studio_en_US from './locales/studio/en_US.json';
import studio_fi_FI from './locales/studio/fi_FI.json';

describe('lazy locale loading', () => {
  afterEach(async () => {
    await i18n.changeLanguage(DEFAULT_LOCALE);
  });

  it('bundles only the default locale up front', () => {
    expect(i18n.hasResourceBundle(DEFAULT_LOCALE, 'common')).toBe(true);
    expect(i18n.hasResourceBundle('ru_RU', 'common')).toBe(false);
  });

  it('has a loader for every non-default supported locale', () => {
    const lazy = SUPPORTED_LOCALES.map((locale) => locale.code).filter(
      (code) => code !== DEFAULT_LOCALE,
    );
    expect(Object.keys(localeLoaders).sort()).toEqual([...lazy].sort());
  });

  it('loads every namespace of a locale before changeLanguage resolves', async () => {
    await i18n.changeLanguage('fi_FI');
    expect(i18n.t('web:nav.listen')).toBe('Kuuntele');
    expect(i18n.t('discovery:recommendationError')).toBe(
      fi_FI.discovery.recommendationError,
    );
  });

  it('falls back to English for namespaces a locale lacks', async () => {
    await i18n.changeLanguage('de_DE');
    expect(i18n.t('common:actions.save')).toBe('Speichern');
    expect(i18n.t('web:nav.listen')).toBe('Listen');
  });

  it('keeps English for unknown language codes', async () => {
    await i18n.changeLanguage('xx_XX');
    expect(i18n.t('web:nav.listen')).toBe('Listen');
  });

  it('loads the admin namespace only on request, then for every switch', async () => {
    expect(i18n.hasResourceBundle(DEFAULT_LOCALE, 'admin')).toBe(false);
    await loadAdminNamespace();
    expect(i18n.t('admin:adminNav.sections')).toBe(
      admin_en_US.adminNav.sections,
    );
    await i18n.changeLanguage('fi_FI');
    expect(i18n.t('admin:adminNav.sections')).toBe(
      admin_fi_FI.adminNav.sections,
    );
    await i18n.changeLanguage('de_DE');
    expect(i18n.t('admin:adminNav.sections')).toBe(
      admin_en_US.adminNav.sections,
    );
  });

  it('loads the studio namespace only on request, then for every switch', async () => {
    expect(i18n.hasResourceBundle(DEFAULT_LOCALE, 'studio')).toBe(false);
    await loadStudioNamespace();
    expect(i18n.t('studio:studioHub.recentActivity')).toBe(
      studio_en_US.studioHub.recentActivity,
    );
    await i18n.changeLanguage('fi_FI');
    expect(i18n.t('studio:studioHub.recentActivity')).toBe(
      studio_fi_FI.studioHub.recentActivity,
    );
    await i18n.changeLanguage('de_DE');
    expect(i18n.t('studio:studioHub.recentActivity')).toBe(
      studio_en_US.studioHub.recentActivity,
    );
  });

  it('bundles English listen strings and loads Finnish on switch', async () => {
    expect(i18n.hasResourceBundle(DEFAULT_LOCALE, 'listen')).toBe(true);
    expect(i18n.t('listen:welcomeStrip.independentMusicLive')).toBe(
      listen_en_US.welcomeStrip.independentMusicLive,
    );
    await loadListenNamespace();
    await i18n.changeLanguage('fi_FI');
    expect(i18n.t('listen:welcomeStrip.independentMusicLive')).toBe(
      listen_fi_FI.welcomeStrip.independentMusicLive,
    );
  });
});
