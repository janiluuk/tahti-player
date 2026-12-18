import { WifiOffIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ButtonLink } from '@tahti-player/ui';

import { isDesktopApp } from '../lib/desktopApp';
import { getNativeLibrary } from '../lib/nativeLibrary';

export function DesktopOfflineBanner() {
  const { t } = useTranslation('web');
  const desktopApp = isDesktopApp();
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (online) {
    return null;
  }

  const hasLocalLibrary = desktopApp && getNativeLibrary() !== null;

  return (
    <div
      role="status"
      data-testid="desktop-offline-banner"
      className="border-border bg-background-secondary text-foreground flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-xs sm:px-6"
    >
      <div className="flex min-w-0 items-center gap-2">
        <WifiOffIcon size={14} className="shrink-0" aria-hidden />
        <span>
          {desktopApp
            ? t('nav.desktopOfflineNotice')
            : t('nav.webOfflineNotice')}
        </span>
      </div>
      {hasLocalLibrary ? (
        <ButtonLink
          to="/library/files"
          search={{ kind: 'local' }}
          size="xs"
          variant="secondary"
        >
          {t('nav.openLocalFiles')}
        </ButtonLink>
      ) : null}
    </div>
  );
}
