import type { BackendModule, ReadCallback, ResourceKey } from 'i18next';

import type { DEFAULT_LOCALE, LocaleCode } from './locales';

type Catalog = Record<string, ResourceKey>;
type CatalogModule = { default: Catalog };

export const localeLoaders: Record<
  Exclude<LocaleCode, typeof DEFAULT_LOCALE>,
  () => Promise<CatalogModule>
> = {
  fi_FI: () => import('./locales/fi_FI.json'),
  de_DE: () => import('./locales/de_DE.json'),
  es_ES: () => import('./locales/es_ES.json'),
  fr_FR: () => import('./locales/fr_FR.json'),
  it_IT: () => import('./locales/it_IT.json'),
  ja_JP: () => import('./locales/ja_JP.json'),
  pl_PL: () => import('./locales/pl_PL.json'),
  pt_BR: () => import('./locales/pt_BR.json'),
  ru_RU: () => import('./locales/ru_RU.json'),
  zh_CN: () => import('./locales/zh_CN.json'),
};

/**
 * Admin strings live outside the locale catalogs so only admin routes
 * download them; i18next asks the backend for them on
 * `loadNamespaces('admin')`. Locales without an admin catalog fall back to
 * English.
 */
export const ADMIN_NAMESPACE = 'admin';

const adminLoaders: Record<string, () => Promise<{ default: ResourceKey }>> = {
  en_US: () => import('./locales/admin/en_US.json'),
  fi_FI: () => import('./locales/admin/fi_FI.json'),
};

/**
 * Studio strings follow the admin pattern: a separate catalog per language
 * that only Studio route chunks download.
 */
export const STUDIO_NAMESPACE = 'studio';

const studioLoaders: Record<string, () => Promise<{ default: ResourceKey }>> = {
  en_US: () => import('./locales/studio/en_US.json'),
  fi_FI: () => import('./locales/studio/fi_FI.json'),
};

/**
 * Listen home / widget strings follow the same pattern so the main `web`
 * catalog stays smaller for Studio and Admin routes.
 */
export const LISTEN_NAMESPACE = 'listen';

const listenLoaders: Record<string, () => Promise<{ default: ResourceKey }>> = {
  en_US: () => import('./locales/listen/en_US.json'),
  fi_FI: () => import('./locales/listen/fi_FI.json'),
};

/**
 * Discover feed / events / parties strings follow the same pattern so Listen
 * and Studio routes do not download them until Discover is opened.
 */
export const DISCOVER_NAMESPACE = 'discover';

const discoverLoaders: Record<string, () => Promise<{ default: ResourceKey }>> =
  {
    en_US: () => import('./locales/discover/en_US.json'),
    fi_FI: () => import('./locales/discover/fi_FI.json'),
  };

/**
 * Governance and transparency strings follow the same pattern so Listen,
 * Discover and Studio routes do not download them until opened.
 */
export const GOVERNANCE_NAMESPACE = 'governance';

const governanceLoaders: Record<
  string,
  () => Promise<{ default: ResourceKey }>
> = {
  en_US: () => import('./locales/governance/en_US.json'),
  fi_FI: () => import('./locales/governance/fi_FI.json'),
};

export const SETTINGS_NAMESPACE = 'settings';

const settingsLoaders: Record<string, () => Promise<{ default: ResourceKey }>> =
  {
    en_US: () => import('./locales/settings/en_US.json'),
    fi_FI: () => import('./locales/settings/fi_FI.json'),
  };

export const LIBRARY_NAMESPACE = 'library';

const libraryLoaders: Record<string, () => Promise<{ default: ResourceKey }>> =
  {
    en_US: () => import('./locales/library/en_US.json'),
    fi_FI: () => import('./locales/library/fi_FI.json'),
  };

export const CHANNEL_NAMESPACE = 'channel';

const channelLoaders: Record<string, () => Promise<{ default: ResourceKey }>> =
  {
    en_US: () => import('./locales/channel/en_US.json'),
    fi_FI: () => import('./locales/channel/fi_FI.json'),
  };

const pending = new Map<string, Promise<Catalog>>();
const pendingAdmin = new Map<string, Promise<ResourceKey>>();
const pendingStudio = new Map<string, Promise<ResourceKey>>();
const pendingListen = new Map<string, Promise<ResourceKey>>();
const pendingDiscover = new Map<string, Promise<ResourceKey>>();
const pendingGovernance = new Map<string, Promise<ResourceKey>>();
const pendingSettings = new Map<string, Promise<ResourceKey>>();
const pendingLibrary = new Map<string, Promise<ResourceKey>>();
const pendingChannel = new Map<string, Promise<ResourceKey>>();

function loadSeparateCatalog(
  loaders: Record<string, () => Promise<{ default: ResourceKey }>>,
  cache: Map<string, Promise<ResourceKey>>,
  language: string,
): Promise<ResourceKey> {
  const loader = loaders[language];
  if (!loader) {
    return Promise.resolve({});
  }
  let catalog = cache.get(language);
  if (!catalog) {
    catalog = loader().then((module) => module.default);
    catalog.catch(() => cache.delete(language));
    cache.set(language, catalog);
  }
  return catalog;
}

function loadAdminCatalog(language: string): Promise<ResourceKey> {
  return loadSeparateCatalog(adminLoaders, pendingAdmin, language);
}

function loadStudioCatalog(language: string): Promise<ResourceKey> {
  return loadSeparateCatalog(studioLoaders, pendingStudio, language);
}

function loadListenCatalog(language: string): Promise<ResourceKey> {
  return loadSeparateCatalog(listenLoaders, pendingListen, language);
}

function loadDiscoverCatalog(language: string): Promise<ResourceKey> {
  return loadSeparateCatalog(discoverLoaders, pendingDiscover, language);
}

function loadGovernanceCatalog(language: string): Promise<ResourceKey> {
  return loadSeparateCatalog(governanceLoaders, pendingGovernance, language);
}

function loadSettingsCatalog(language: string): Promise<ResourceKey> {
  return loadSeparateCatalog(settingsLoaders, pendingSettings, language);
}

function loadLibraryCatalog(language: string): Promise<ResourceKey> {
  return loadSeparateCatalog(libraryLoaders, pendingLibrary, language);
}

function loadChannelCatalog(language: string): Promise<ResourceKey> {
  return loadSeparateCatalog(channelLoaders, pendingChannel, language);
}

function loadNamespaceCatalog(
  language: string,
  namespace: string,
): Promise<ResourceKey> {
  if (namespace === ADMIN_NAMESPACE) {
    return loadAdminCatalog(language);
  }
  if (namespace === STUDIO_NAMESPACE) {
    return loadStudioCatalog(language);
  }
  if (namespace === LISTEN_NAMESPACE) {
    return loadListenCatalog(language);
  }
  if (namespace === DISCOVER_NAMESPACE) {
    return loadDiscoverCatalog(language);
  }
  if (namespace === GOVERNANCE_NAMESPACE) {
    return loadGovernanceCatalog(language);
  }
  if (namespace === SETTINGS_NAMESPACE) {
    return loadSettingsCatalog(language);
  }
  if (namespace === LIBRARY_NAMESPACE) {
    return loadLibraryCatalog(language);
  }
  if (namespace === CHANNEL_NAMESPACE) {
    return loadChannelCatalog(language);
  }
  return loadLocaleCatalog(language).then((all) => all[namespace] ?? {});
}

function isLazyLocale(
  language: string,
): language is keyof typeof localeLoaders {
  return Object.hasOwn(localeLoaders, language);
}

export function loadLocaleCatalog(language: string): Promise<Catalog> {
  if (!isLazyLocale(language)) {
    return Promise.resolve({});
  }
  let catalog = pending.get(language);
  if (!catalog) {
    catalog = localeLoaders[language]().then((module) => module.default);
    // A failed chunk fetch must not poison later switches back to this locale.
    catalog.catch(() => pending.delete(language));
    pending.set(language, catalog);
  }
  return catalog;
}

/**
 * i18next asks per (language, namespace); each locale is one JSON chunk, so
 * all namespaces of a language share a single import.
 */
export const lazyLocaleBackend: BackendModule = {
  type: 'backend',
  init() {},
  read(language: string, namespace: string, callback: ReadCallback) {
    loadNamespaceCatalog(language, namespace).then(
      (resources) => callback(null, resources),
      (error: unknown) =>
        callback(
          error instanceof Error ? error : new Error(String(error)),
          false,
        ),
    );
  },
};
