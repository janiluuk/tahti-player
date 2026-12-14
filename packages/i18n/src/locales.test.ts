import { describe, expect, it } from 'vitest';

import {
  DEFAULT_LOCALE,
  isLocaleCode,
  matchBrowserLocales,
  SUPPORTED_LOCALES,
  toBcp47,
} from './locales';
import account_en_US from './locales/account/en_US.json';
import account_fi_FI from './locales/account/fi_FI.json';
import admin_en_US from './locales/admin/en_US.json';
import admin_fi_FI from './locales/admin/fi_FI.json';
import channel_en_US from './locales/channel/en_US.json';
import channel_fi_FI from './locales/channel/fi_FI.json';
import community_en_US from './locales/community/en_US.json';
import community_fi_FI from './locales/community/fi_FI.json';
import de_DE from './locales/de_DE.json';
import discover_en_US from './locales/discover/en_US.json';
import discover_fi_FI from './locales/discover/fi_FI.json';
import en_US from './locales/en_US.json';
import fi_FI from './locales/fi_FI.json';
import governance_en_US from './locales/governance/en_US.json';
import governance_fi_FI from './locales/governance/fi_FI.json';
import help_en_US from './locales/help/en_US.json';
import help_fi_FI from './locales/help/fi_FI.json';
import library_en_US from './locales/library/en_US.json';
import library_fi_FI from './locales/library/fi_FI.json';
import listen_en_US from './locales/listen/en_US.json';
import listen_fi_FI from './locales/listen/fi_FI.json';
import radio_en_US from './locales/radio/en_US.json';
import radio_fi_FI from './locales/radio/fi_FI.json';
import settings_en_US from './locales/settings/en_US.json';
import settings_fi_FI from './locales/settings/fi_FI.json';
import studio_en_US from './locales/studio/en_US.json';
import studio_fi_FI from './locales/studio/fi_FI.json';

function collectKeys(value: unknown, prefix = ''): string[] {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.entries(value as Record<string, unknown>).flatMap(
      ([key, nested]) => collectKeys(nested, prefix ? `${prefix}.${key}` : key),
    );
  }
  return prefix ? [prefix] : [];
}

describe('locale registry', () => {
  it('lists Finnish next to English', () => {
    expect(SUPPORTED_LOCALES.map((locale) => locale.code)).toContain('fi_FI');
    expect(SUPPORTED_LOCALES[1]?.code).toBe('fi_FI');
  });

  it('accepts only registered locale codes', () => {
    expect(isLocaleCode('fi_FI')).toBe(true);
    expect(isLocaleCode('en_US')).toBe(true);
    expect(isLocaleCode('fi')).toBe(false);
    expect(isLocaleCode(null)).toBe(false);
  });

  it('maps Finnish browser tags to fi_FI', () => {
    expect(matchBrowserLocales(['fi-FI', 'en'])).toBe('fi_FI');
    expect(matchBrowserLocales(['fi'])).toBe('fi_FI');
    expect(matchBrowserLocales(['sv-FI', 'en-US'])).toBe('en_US');
    expect(matchBrowserLocales([])).toBe(DEFAULT_LOCALE);
  });

  it('converts registry codes to BCP 47', () => {
    expect(toBcp47('fi_FI')).toBe('fi-FI');
    expect(toBcp47('en_US')).toBe('en-US');
  });
});

describe('admin namespace', () => {
  it('shares no key with the web namespace', () => {
    const web = new Set(collectKeys(en_US.web));
    expect(collectKeys(admin_en_US).filter((key) => web.has(key))).toEqual([]);
  });

  it('is not part of any bundled locale catalog', () => {
    expect(Object.keys(en_US)).not.toContain('admin');
    expect(Object.keys(fi_FI)).not.toContain('admin');
  });
});

describe('studio namespace', () => {
  it('shares no key with the web or admin namespaces', () => {
    const taken = new Set([
      ...collectKeys(en_US.web),
      ...collectKeys(admin_en_US),
    ]);
    expect(collectKeys(studio_en_US).filter((key) => taken.has(key))).toEqual(
      [],
    );
  });

  it('is not part of any bundled locale catalog', () => {
    expect(Object.keys(en_US)).not.toContain('studio');
    expect(Object.keys(fi_FI)).not.toContain('studio');
  });

  it('owns the Fans hub strings, moved out of web', () => {
    const fansKeys = collectKeys(studio_en_US.studioFans);
    expect(fansKeys.length).toBeGreaterThan(0);
    expect(Object.keys(en_US.web)).not.toContain('studioFans');
    expect(Object.keys(fi_FI.web)).not.toContain('studioFans');
    expect(collectKeys(studio_fi_FI.studioFans)).toEqual(fansKeys);
  });
});

describe('listen namespace', () => {
  it('shares no key with the web, admin or studio namespaces', () => {
    const taken = new Set([
      ...collectKeys(en_US.web),
      ...collectKeys(admin_en_US),
      ...collectKeys(studio_en_US),
    ]);
    expect(collectKeys(listen_en_US).filter((key) => taken.has(key))).toEqual(
      [],
    );
  });

  it('is not part of any bundled locale catalog file', () => {
    expect(Object.keys(en_US)).not.toContain('listen');
    expect(Object.keys(fi_FI)).not.toContain('listen');
  });

  it('owns the first Listen home groups moved out of web', () => {
    for (const group of [
      'welcomeStrip',
      'homeNews',
      'listenSection',
      'listenAddonsPanelStates',
      'addListenWidget',
      'addListenWidgetSpotify',
      'listenLayout',
      'listenerWorldMap',
      'listenBrainzRow',
      'removeWidgetDialog',
      'discoWidgetManager',
      'listenerWidgets',
      'listenerWidgetTypes',
      'listenAdminStringsBatch37',
    ] as const) {
      expect(Object.keys(en_US.web)).not.toContain(group);
      expect(Object.keys(fi_FI.web)).not.toContain(group);
      expect(collectKeys(listen_fi_FI[group])).toEqual(
        collectKeys(listen_en_US[group]),
      );
    }
  });
});

describe('discover namespace', () => {
  it('shares no key with the web, admin, studio or listen namespaces', () => {
    const taken = new Set([
      ...collectKeys(en_US.web),
      ...collectKeys(admin_en_US),
      ...collectKeys(studio_en_US),
      ...collectKeys(listen_en_US),
    ]);
    expect(collectKeys(discover_en_US).filter((key) => taken.has(key))).toEqual(
      [],
    );
  });

  it('is not part of any bundled locale catalog file', () => {
    expect(Object.keys(en_US)).not.toContain('discover');
    expect(Object.keys(fi_FI)).not.toContain('discover');
  });

  it('owns the Discover beachhead groups moved out of web', () => {
    for (const group of [
      'discover',
      'discoverEvents',
      'discoverEventsFilters',
      'discoverParties',
      'discoverViewBatch33',
      'discoverViewFields',
      'discoverViewText',
      'discoverWaveformPlayer',
      'discoverWaveformPlayerStates',
      'discoverWidgetCard',
    ] as const) {
      expect(Object.keys(en_US.web)).not.toContain(group);
      expect(Object.keys(fi_FI.web)).not.toContain(group);
      expect(collectKeys(discover_fi_FI[group])).toEqual(
        collectKeys(discover_en_US[group]),
      );
    }
  });
});

describe('governance namespace', () => {
  it('shares no key with the web, admin, studio, listen or discover namespaces', () => {
    const taken = new Set([
      ...collectKeys(en_US.web),
      ...collectKeys(admin_en_US),
      ...collectKeys(studio_en_US),
      ...collectKeys(listen_en_US),
      ...collectKeys(discover_en_US),
    ]);
    expect(
      collectKeys(governance_en_US).filter((key) => taken.has(key)),
    ).toEqual([]);
  });

  it('is not part of any bundled locale catalog file', () => {
    expect(Object.keys(en_US)).not.toContain('governance');
    expect(Object.keys(fi_FI)).not.toContain('governance');
  });

  it('owns the governance and transparency groups moved out of web', () => {
    for (const group of [
      'governancePublic',
      'governanceLabels',
      'governanceNav',
      'transparencyPage',
      'transparencyMethodology',
      'motionCard',
      'electionsPanel',
    ] as const) {
      expect(Object.keys(en_US.web)).not.toContain(group);
      expect(Object.keys(fi_FI.web)).not.toContain(group);
      expect(collectKeys(governance_fi_FI[group])).toEqual(
        collectKeys(governance_en_US[group]),
      );
    }
  });
});

describe('settings namespace', () => {
  it('shares no key with the web, admin, studio, listen, discover or governance namespaces', () => {
    const taken = new Set([
      ...collectKeys(en_US.web),
      ...collectKeys(admin_en_US),
      ...collectKeys(studio_en_US),
      ...collectKeys(listen_en_US),
      ...collectKeys(discover_en_US),
      ...collectKeys(governance_en_US),
    ]);
    expect(collectKeys(settings_en_US).filter((key) => taken.has(key))).toEqual(
      [],
    );
  });

  it('is not part of any bundled locale catalog file', () => {
    expect(Object.keys(en_US)).not.toContain('settings');
    expect(Object.keys(fi_FI)).not.toContain('settings');
  });

  it('owns the settings groups moved out of web', () => {
    for (const group of [
      'settingsNav',
      'settingsPlayback',
      'settingsThemes',
      'settingsIntegrations',
      'authToasts',
      'toggles',
      'myReports',
    ] as const) {
      expect(Object.keys(en_US.web)).not.toContain(group);
      expect(Object.keys(fi_FI.web)).not.toContain(group);
      expect(collectKeys(settings_fi_FI[group])).toEqual(
        collectKeys(settings_en_US[group]),
      );
    }
  });
});

describe('library namespace', () => {
  it('shares no key with the web, admin, studio, listen, discover, governance or settings namespaces', () => {
    const taken = new Set([
      ...collectKeys(en_US.web),
      ...collectKeys(admin_en_US),
      ...collectKeys(studio_en_US),
      ...collectKeys(listen_en_US),
      ...collectKeys(discover_en_US),
      ...collectKeys(governance_en_US),
      ...collectKeys(settings_en_US),
    ]);
    expect(collectKeys(library_en_US).filter((key) => taken.has(key))).toEqual(
      [],
    );
  });

  it('is not part of any bundled locale catalog file', () => {
    expect(Object.keys(en_US)).not.toContain('library');
    expect(Object.keys(fi_FI)).not.toContain('library');
  });

  it('owns the library groups moved out of web', () => {
    for (const group of [
      'desktopLibraryContent',
      'desktopLibraryDialogs',
      'libraryRoots',
      'localLibraryTools',
      'providerSetImport',
      'djSettings',
      'mixColor',
      'duplicatesDialog',
      'backupRestore',
      'trackOrganize',
      'playlistImport',
    ] as const) {
      expect(Object.keys(en_US.web)).not.toContain(group);
      expect(Object.keys(fi_FI.web)).not.toContain(group);
      expect(collectKeys(library_fi_FI[group])).toEqual(
        collectKeys(library_en_US[group]),
      );
    }
  });
});

describe('channel namespace', () => {
  it('shares no key with the web, admin, studio, listen, discover, governance, settings or library namespaces', () => {
    const taken = new Set([
      ...collectKeys(en_US.web),
      ...collectKeys(admin_en_US),
      ...collectKeys(studio_en_US),
      ...collectKeys(listen_en_US),
      ...collectKeys(discover_en_US),
      ...collectKeys(governance_en_US),
      ...collectKeys(settings_en_US),
      ...collectKeys(library_en_US),
    ]);
    expect(collectKeys(channel_en_US).filter((key) => taken.has(key))).toEqual(
      [],
    );
  });

  it('is not part of any bundled locale catalog file', () => {
    expect(Object.keys(en_US)).not.toContain('channel');
    expect(Object.keys(fi_FI)).not.toContain('channel');
  });

  it('owns the channel, artist and track detail groups moved out of web', () => {
    for (const group of [
      'channelBlocks',
      'channelPagePreview',
      'channelSetup',
      'artistProfileSections',
      'downloadGate',
      'trackHero',
    ] as const) {
      expect(Object.keys(en_US.web)).not.toContain(group);
      expect(Object.keys(fi_FI.web)).not.toContain(group);
      expect(collectKeys(channel_fi_FI[group])).toEqual(
        collectKeys(channel_en_US[group]),
      );
    }
  });
});

describe('help, community, radio and account namespaces', () => {
  const namespaces = {
    help: [help_en_US, help_fi_FI],
    community: [community_en_US, community_fi_FI],
    radio: [radio_en_US, radio_fi_FI],
    account: [account_en_US, account_fi_FI],
  } as const;
  const others = [
    en_US.web,
    admin_en_US,
    studio_en_US,
    listen_en_US,
    discover_en_US,
    governance_en_US,
    settings_en_US,
    library_en_US,
    channel_en_US,
  ];

  for (const [name, [english, finnish]] of Object.entries(namespaces)) {
    it(`keeps ${name} out of every bundled locale catalog file`, () => {
      expect(Object.keys(en_US)).not.toContain(name);
      expect(Object.keys(fi_FI)).not.toContain(name);
    });

    it(`shares no ${name} group with any other namespace`, () => {
      const taken = new Set([
        ...others.flatMap((catalog) => Object.keys(catalog)),
        ...Object.entries(namespaces)
          .filter(([other]) => other !== name)
          .flatMap(([, [catalog]]) => Object.keys(catalog)),
      ]);
      expect(Object.keys(english).filter((group) => taken.has(group))).toEqual(
        [],
      );
    });

    it(`has the same ${name} keys in Finnish as in English`, () => {
      const englishKeys = collectKeys(english);
      const finnishKeys = collectKeys(finnish);
      expect(englishKeys.filter((key) => !finnishKeys.includes(key))).toEqual(
        [],
      );
      expect(finnishKeys.filter((key) => !englishKeys.includes(key))).toEqual(
        [],
      );
    });
  }

  it('owns the Help, Onboarding, Messages, Radio schedule and Subscribe groups', () => {
    expect(Object.keys(help_en_US)).toEqual(
      expect.arrayContaining(['helpHub', 'helpView', 'onboarding']),
    );
    expect(Object.keys(community_en_US)).toEqual(
      expect.arrayContaining(['dm', 'jamView', 'discussionsPage']),
    );
    expect(Object.keys(radio_en_US)).toContain('radioScheduleView');
    expect(Object.keys(account_en_US)).toContain('subscribeView');
    for (const group of [
      'helpHub',
      'dm',
      'radioScheduleView',
      'subscribeView',
    ]) {
      expect(Object.keys(en_US.web)).not.toContain(group);
      expect(Object.keys(fi_FI.web)).not.toContain(group);
    }
  });
});

describe('Finnish catalog', () => {
  it('covers every English key', () => {
    const englishKeys = collectKeys(en_US);
    const finnishKeys = new Set(collectKeys(fi_FI));
    expect(englishKeys.filter((key) => !finnishKeys.has(key))).toEqual([]);
  });

  it('has no web key that English lacks', () => {
    const englishWeb = new Set(collectKeys(en_US.web));
    expect(
      collectKeys(fi_FI.web).filter((key) => !englishWeb.has(key)),
    ).toEqual([]);
  });

  it('has a web key for every English web key', () => {
    const finnishWeb = new Set(collectKeys(fi_FI.web));
    expect(
      collectKeys(en_US.web).filter((key) => !finnishWeb.has(key)),
    ).toEqual([]);
  });

  it('has the same admin keys as English', () => {
    const englishAdmin = collectKeys(admin_en_US);
    const finnishAdmin = collectKeys(admin_fi_FI);
    expect(englishAdmin.filter((key) => !finnishAdmin.includes(key))).toEqual(
      [],
    );
    expect(finnishAdmin.filter((key) => !englishAdmin.includes(key))).toEqual(
      [],
    );
  });

  it('has the same studio keys as English', () => {
    const englishStudio = collectKeys(studio_en_US);
    const finnishStudio = collectKeys(studio_fi_FI);
    expect(englishStudio.filter((key) => !finnishStudio.includes(key))).toEqual(
      [],
    );
    expect(finnishStudio.filter((key) => !englishStudio.includes(key))).toEqual(
      [],
    );
  });

  it('has the same discover keys as English', () => {
    const englishDiscover = collectKeys(discover_en_US);
    const finnishDiscover = collectKeys(discover_fi_FI);
    expect(
      englishDiscover.filter((key) => !finnishDiscover.includes(key)),
    ).toEqual([]);
    expect(
      finnishDiscover.filter((key) => !englishDiscover.includes(key)),
    ).toEqual([]);
  });

  it('has the same listen keys as English', () => {
    const englishListen = collectKeys(listen_en_US);
    const finnishListen = collectKeys(listen_fi_FI);
    expect(englishListen.filter((key) => !finnishListen.includes(key))).toEqual(
      [],
    );
    expect(finnishListen.filter((key) => !englishListen.includes(key))).toEqual(
      [],
    );
  });

  it('has the same governance keys as English', () => {
    const englishGovernance = collectKeys(governance_en_US);
    const finnishGovernance = collectKeys(governance_fi_FI);
    expect(
      englishGovernance.filter((key) => !finnishGovernance.includes(key)),
    ).toEqual([]);
    expect(
      finnishGovernance.filter((key) => !englishGovernance.includes(key)),
    ).toEqual([]);
  });

  it('has the same settings keys as English', () => {
    const englishSettings = collectKeys(settings_en_US);
    const finnishSettings = collectKeys(settings_fi_FI);
    expect(
      englishSettings.filter((key) => !finnishSettings.includes(key)),
    ).toEqual([]);
    expect(
      finnishSettings.filter((key) => !englishSettings.includes(key)),
    ).toEqual([]);
  });

  it('has the same library keys as English', () => {
    const englishLibrary = collectKeys(library_en_US);
    const finnishLibrary = collectKeys(library_fi_FI);
    expect(
      englishLibrary.filter((key) => !finnishLibrary.includes(key)),
    ).toEqual([]);
    expect(
      finnishLibrary.filter((key) => !englishLibrary.includes(key)),
    ).toEqual([]);
  });

  it('has the same channel keys as English', () => {
    const englishChannel = collectKeys(channel_en_US);
    const finnishChannel = collectKeys(channel_fi_FI);
    expect(
      englishChannel.filter((key) => !finnishChannel.includes(key)),
    ).toEqual([]);
    expect(
      finnishChannel.filter((key) => !englishChannel.includes(key)),
    ).toEqual([]);
  });

  it('does not leave Finnish strings identical to German Crowdin leftovers', () => {
    expect(fi_FI.common.app.name).toBe('Tahti Player');
    expect(fi_FI.web.nav.listen).toBe('Kuuntele');
    expect(fi_FI.web.language.label).toBe('Kieli');
  });

  it('keeps Crowdin German on its own catalog', () => {
    expect(de_DE.common.actions.save).toBe('Speichern');
  });
});
