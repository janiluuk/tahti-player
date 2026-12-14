import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import {
  ACCOUNT_NAMESPACE,
  ADMIN_NAMESPACE,
  CHANNEL_NAMESPACE,
  COMMUNITY_NAMESPACE,
  DISCOVER_NAMESPACE,
  GOVERNANCE_NAMESPACE,
  HELP_NAMESPACE,
  lazyLocaleBackend,
  LIBRARY_NAMESPACE,
  LISTEN_NAMESPACE,
  RADIO_NAMESPACE,
  SETTINGS_NAMESPACE,
  STUDIO_NAMESPACE,
} from './lazyLocales';
import { DEFAULT_LOCALE } from './locales';
import en_US from './locales/en_US.json';
import listen_en_US from './locales/listen/en_US.json';

export const resources = {
  en_US: {
    ...en_US,
    [LISTEN_NAMESPACE]: listen_en_US,
  },
} as const;

// Re-evaluating this module (HMR, vitest resetModules) must not re-init the
// shared i18next singleton: init replaces the resource store while the
// backend still reports lazily loaded locales as loaded, so they never reload.
if (!i18n.isInitialized) {
  i18n
    .use(lazyLocaleBackend)
    .use(initReactI18next)
    .init({
      showSupportNotice: false, // disables console.log advertisement spam
      resources,
      // Lets the backend fetch languages missing from `resources`; without it
      // i18next treats bundled resources as the complete set.
      partialBundledLanguages: true,
      load: 'currentOnly',
      lng: DEFAULT_LOCALE,
      fallbackLng: DEFAULT_LOCALE,
      defaultNS: 'common',
      // Every catalog namespace, so a lazily loaded locale fetches all of them
      // on changeLanguage instead of only the ones a component has requested.
      ns: Object.keys(resources.en_US),
      interpolation: {
        escapeValue: false,
      },
      react: {
        useSuspense: false,
      },
    });
}

/** Resolves once the admin strings for the current language (and English) are loaded. */
export function loadAdminNamespace(): Promise<void> {
  return i18n.loadNamespaces(ADMIN_NAMESPACE);
}

/** Resolves once the studio strings for the current language (and English) are loaded. */
export function loadStudioNamespace(): Promise<void> {
  return i18n.loadNamespaces(STUDIO_NAMESPACE);
}

/** Resolves once the listen strings for the current language (and English) are loaded. */
export function loadListenNamespace(): Promise<void> {
  return i18n.loadNamespaces(LISTEN_NAMESPACE);
}

/** Resolves once the discover strings for the current language (and English) are loaded. */
export function loadDiscoverNamespace(): Promise<void> {
  return i18n.loadNamespaces(DISCOVER_NAMESPACE);
}

/** Resolves once the governance strings for the current language (and English) are loaded. */
export function loadGovernanceNamespace(): Promise<void> {
  return i18n.loadNamespaces(GOVERNANCE_NAMESPACE);
}

export function loadSettingsNamespace(): Promise<void> {
  return i18n.loadNamespaces(SETTINGS_NAMESPACE);
}

export function loadLibraryNamespace(): Promise<void> {
  return i18n.loadNamespaces(LIBRARY_NAMESPACE);
}

export function loadChannelNamespace(): Promise<void> {
  return i18n.loadNamespaces(CHANNEL_NAMESPACE);
}

export function loadHelpNamespace(): Promise<void> {
  return i18n.loadNamespaces(HELP_NAMESPACE);
}

export function loadCommunityNamespace(): Promise<void> {
  return i18n.loadNamespaces(COMMUNITY_NAMESPACE);
}

export function loadRadioNamespace(): Promise<void> {
  return i18n.loadNamespaces(RADIO_NAMESPACE);
}

export function loadAccountNamespace(): Promise<void> {
  return i18n.loadNamespaces(ACCOUNT_NAMESPACE);
}

export default i18n;
