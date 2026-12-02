import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { i18n } from '@tahti-player/i18n';

import { CHANNEL_PAGE_ITEM_META } from './channelPageLayout';
import { chatActivityLabel } from './chatActivity';
import { COUNTRIES, countryName } from './countries';
import { GRAFANA_DASHBOARDS, MONITORING_SERVICES } from './grafanaMonitoring';
import { LIBRARY_SORT_OPTIONS } from './librarySort';
import { streamFailureDescription, streamFailureLabel } from './streamFailure';

describe('lib strings follow the UI language', () => {
  beforeAll(async () => {
    await i18n.loadLanguages('fi_FI');
  });

  afterAll(async () => {
    await i18n.changeLanguage('en_US');
  });

  it('reads English by default', async () => {
    await i18n.changeLanguage('en_US');
    expect(streamFailureLabel({ reason: 'timeout' })).toBe('Timed out');
    expect(CHANNEL_PAGE_ITEM_META.hero.label).toBe('Live stage');
    expect(GRAFANA_DASHBOARDS.vital.title).toBe('Vital services');
    expect(chatActivityLabel({ count: 2, atLeast: false, lastTs: null })).toBe(
      '2 messages',
    );
    expect(countryName('fi')).toBe('Finland');
  });

  it('switches constants and messages to Finnish without a reload', async () => {
    await i18n.changeLanguage('fi_FI');
    expect(streamFailureLabel({ reason: 'timeout' })).toBe('Aikakatkaisu');
    expect(streamFailureDescription({ reason: 'http', status: 404 })).toBe(
      'Aseman palvelin vastasi koodilla HTTP 404.',
    );
    expect(CHANNEL_PAGE_ITEM_META.hero.label).toBe('Live-lava');
    expect(CHANNEL_PAGE_ITEM_META.feed.hint).not.toMatch(/Artist updates/);
    expect(GRAFANA_DASHBOARDS.vital.title).toBe('Elintärkeät palvelut');
    expect(MONITORING_SERVICES[0]?.description).toBe(
      'Fastify-API:n kunto ja riippuvuustarkistukset.',
    );
    expect(LIBRARY_SORT_OPTIONS[0]?.label).toBe('Uusimmat ensin');
    expect(chatActivityLabel({ count: 1, atLeast: false, lastTs: null })).toBe(
      '1 viesti',
    );
    expect(COUNTRIES.find((country) => country.code === 'FI')?.name).toBe(
      'Suomi',
    );
  });

  it('has Finnish for the API error fallbacks', async () => {
    await i18n.changeLanguage('fi_FI');
    expect(i18n.t('web:apiErrors.saveFailed')).toBe('Tallennus epäonnistui');
    expect(i18n.t('admin:adminApiErrors.userNotFound')).toBe(
      'Käyttäjää ei löytynyt',
    );
  });
});
