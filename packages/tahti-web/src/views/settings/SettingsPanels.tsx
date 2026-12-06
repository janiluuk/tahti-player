import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';

import { loadStudioNamespace, useTranslation } from '@tahti-player/i18n';
import { Loader } from '@tahti-player/ui';

import { getNativeLibrary } from '../../lib/nativeLibrary';
import { useAuthStore } from '../../stores/authStore';
import { settingsNavFor, type SettingsSectionId } from './settingsNav';

const lazyNamed = <T extends Record<string, unknown>>(
  load: () => Promise<T>,
  name: keyof T,
) => lazy(async () => ({ default: (await load())[name] as ComponentType }));

const AccountPanel = lazyNamed(
  () => import('./panels/AccountPanel'),
  'AccountPanel',
);
const SecurityPanel = lazyNamed(
  () => import('./panels/SecurityPanel'),
  'SecurityPanel',
);
const SettingsNotificationsPanel = lazyNamed(
  () => import('./panels/SettingsNotificationsPanel'),
  'SettingsNotificationsPanel',
);
const ArtistPanel = lazyNamed(
  () =>
    Promise.all([import('./panels/ArtistPanel'), loadStudioNamespace()]).then(
      ([module]) => module,
    ),
  'ArtistPanel',
);
const PlaybackSettingsPanel = lazyNamed(
  () => import('./panels/PlaybackSettingsPanel'),
  'PlaybackSettingsPanel',
);
const GeneralPanel = lazyNamed(
  () => import('./panels/GeneralPanel'),
  'GeneralPanel',
);
const LibrarySettingsPanel = lazyNamed(
  () => import('./panels/LibrarySettingsPanel'),
  'LibrarySettingsPanel',
);
const AppearancePanel = lazyNamed(
  () => import('./panels/AppearancePanel'),
  'AppearancePanel',
);
const PluginStorePanel = lazyNamed(
  () => import('../../components/PluginStorePanel'),
  'PluginStorePanel',
);
const WhatsNewPanel = lazyNamed(
  () => import('../WhatsNewView'),
  'WhatsNewPanel',
);

export function SettingsSectionBody({
  section,
}: {
  section: SettingsSectionId;
}) {
  let content: ReactNode;
  const { t } = useTranslation('web');
  const user = useAuthStore((s) => s.user);
  const signedIn = Boolean(user);
  const hasChannel = useAuthStore((s) => Boolean(s.user?.channel));

  switch (section) {
    case 'account':
      content = <AccountPanel />;
      break;
    case 'security':
      content = <SecurityPanel />;
      break;
    case 'notifications':
      content = <SettingsNotificationsPanel />;
      break;
    case 'artist':
      content = <ArtistPanel />;
      break;
    case 'playback':
      content = <PlaybackSettingsPanel />;
      break;
    case 'general':
      content = <GeneralPanel />;
      break;
    case 'library':
      content = <LibrarySettingsPanel />;
      break;
    case 'themes':
      content = <AppearancePanel />;
      break;
    case 'plugin-store':
      content = <PluginStorePanel />;
      break;
    case 'whats-new':
      content = <WhatsNewPanel />;
      break;
    default:
      return null;
  }

  const navItem = settingsNavFor({
    signedIn,
    hasChannel,
    desktopLibrary: Boolean(getNativeLibrary()?.itunesImport),
  }).find((item) => item.id === section);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          {navItem ? t(navItem.labelKey) : null}
        </h1>
        {navItem?.descriptionKey ? (
          <p className="text-foreground-secondary text-sm">
            {t(navItem.descriptionKey)}
          </p>
        ) : null}
      </header>
      <Suspense
        fallback={
          <div className="flex min-h-48 items-center justify-center">
            <Loader label={t('settings.loading')} />
          </div>
        }
      >
        {content}
      </Suspense>
    </div>
  );
}
