import { LogInIcon, SearchIcon, XIcon } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  BackButton,
  Button,
  CenteredLoader,
  cn,
  Dialog,
  Tooltip,
} from '@tahti-player/ui';

import { useOpenedOnce } from '../hooks/useOpenedOnce';
import { isDesktopApp } from '../lib/desktopApp';
import { BroadcastControls } from './app-top-nav/BroadcastControls';
import { MessagesPopover } from './app-top-nav/MessagesPopover';
import { NotificationsPopover } from './app-top-nav/NotificationsPopover';
import { ProcessingIndicator } from './app-top-nav/ProcessingIndicator';
import { iconBtnClass } from './app-top-nav/shared';
import { UserMenu } from './app-top-nav/UserMenu';
import { useTopNavState } from './app-top-nav/useTopNavState';
import { GlobalSearch } from './GlobalSearch';
import { TahtiLogoLink } from './TahtiLogo';

const RadioBookingCalendar = lazy(() =>
  import('./RadioBookingCalendar').then((m) => ({
    default: m.RadioBookingCalendar,
  })),
);
const StreamManagerPanel = lazy(() =>
  import('./StreamManagerPanel').then((m) => ({
    default: m.StreamManagerPanel,
  })),
);

/**
 * Production-parity top bar (StudioTopNav / ChannelHeader chrome):
 * logo left, icon actions right, labels only inside the user dropdown.
 */
export function AppTopNav({ collapsed = false }: { collapsed?: boolean }) {
  const { t } = useTranslation('web');
  const nav = useTopNavState();
  // A browser has its own back and forward; only the desktop app needs them.
  const desktopApp = isDesktopApp();
  const {
    router,
    canGoBack,
    canGoForward,
    user,
    openAuth,
    streamManagerOpen,
    setStreamManagerOpen,
    bookingCalendarOpen,
    setBookingCalendarOpen,
    popupRef,
    hasChannel,
    processingItems,
  } = nav;
  const [phoneSearchOpen, setPhoneSearchOpen] = useState(false);
  const bookingCalendarOpened = useOpenedOnce(bookingCalendarOpen);
  const streamManagerOpened = useOpenedOnce(streamManagerOpen);

  return (
    <header
      data-testid="app-top-nav"
      data-collapsed={collapsed || undefined}
      aria-hidden={collapsed || undefined}
      {...(collapsed ? { inert: '' } : {})}
      className={cn(
        'tahti-theme-chrome border-border bg-background-secondary sticky top-0 z-30 flex shrink-0 items-center justify-between gap-2 px-2 transition-[height,opacity,border-width] duration-200 ease-out motion-reduce:transition-none sm:px-3 md:px-6',
        collapsed
          ? 'h-0 overflow-hidden border-b-0 opacity-0'
          : 'h-14 border-b',
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <TahtiLogoLink markOnly />
        {user && processingItems.length > 0 ? (
          <ProcessingIndicator nav={nav} />
        ) : null}
        {desktopApp ? (
          <div className="flex items-center gap-1">
            <BackButton
              disabled={!canGoBack}
              title={t('nav.goBack')}
              onClick={() => router.history.back()}
            />
            <BackButton
              direction="forward"
              disabled={!canGoForward}
              title={t('nav.goForward')}
              onClick={() => router.history.forward()}
            />
          </div>
        ) : null}
      </div>

      <div className="hidden min-w-0 flex-1 justify-center px-4 sm:flex">
        <GlobalSearch />
      </div>

      <div className="flex shrink-0 items-center gap-1" ref={popupRef}>
        <Tooltip
          content={t('nav.search')}
          side="bottom"
          wrapperClassName="inline-flex sm:hidden"
        >
          <Button
            variant="text"
            size="icon-sm"
            className={iconBtnClass}
            aria-label={t('nav.search')}
            data-testid="topbar-search"
            onClick={() => setPhoneSearchOpen(true)}
          >
            <SearchIcon size={16} />
          </Button>
        </Tooltip>
        {user && hasChannel ? <BroadcastControls nav={nav} /> : null}

        {user ? <NotificationsPopover nav={nav} /> : null}

        {user ? <MessagesPopover nav={nav} /> : null}

        {user ? (
          <UserMenu nav={nav} />
        ) : (
          <Tooltip
            content={t('nav.logIn')}
            side="bottom"
            wrapperClassName="inline-flex"
          >
            <Button
              variant="text"
              size="icon-sm"
              className={iconBtnClass}
              aria-label={t('nav.logIn')}
              data-tour-id="topbar-login"
              onClick={() => openAuth('login')}
            >
              <LogInIcon size={16} />
            </Button>
          </Tooltip>
        )}
      </div>
      {phoneSearchOpen ? (
        <div
          className="bg-background-secondary absolute inset-0 z-10 flex items-center gap-1 px-2 sm:hidden"
          data-testid="phone-search"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setPhoneSearchOpen(false);
            }
          }}
        >
          <GlobalSearch
            autoFocus
            fullWidth
            onDone={() => setPhoneSearchOpen(false)}
          />
          <Tooltip
            content={t('nav.closeSearch')}
            side="bottom"
            wrapperClassName="inline-flex"
          >
            <Button
              variant="text"
              size="icon-sm"
              className={iconBtnClass}
              aria-label={t('nav.closeSearch')}
              onClick={() => setPhoneSearchOpen(false)}
            >
              <XIcon size={16} />
            </Button>
          </Tooltip>
        </div>
      ) : null}
      {bookingCalendarOpened ? (
        <Suspense fallback={null}>
          <RadioBookingCalendar
            isOpen={bookingCalendarOpen}
            onClose={() => setBookingCalendarOpen(false)}
          />
        </Suspense>
      ) : null}
      {streamManagerOpened && user && hasChannel && user.channel ? (
        <Dialog.Root
          isOpen={streamManagerOpen}
          onClose={() => setStreamManagerOpen(false)}
          className="max-w-xl"
        >
          <Dialog.Title>{t('appTopNavText.streamManager')}</Dialog.Title>
          <div className="mt-4">
            <Suspense fallback={<CenteredLoader />}>
              <StreamManagerPanel
                slug={user.channel.slug}
                channelState={user.channel.state}
                defaultExpanded
              />
            </Suspense>
          </div>
        </Dialog.Root>
      ) : null}
    </header>
  );
}
