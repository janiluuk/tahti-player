import { useNavigate, useRouterState } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import {
  loadChannelNamespace,
  loadSettingsNamespace,
  useTranslation,
} from '@tahti-player/i18n';
import {
  PlayerShell,
  PlayerWorkspace,
  RouteTransition,
  Toaster,
} from '@tahti-player/ui';

import { startAuthSession } from '../api/auth-session-client';
import { useAutoHideTopBar } from '../hooks/useAutoHideTopBar';
import { useFirstRunLanding } from '../hooks/useFirstRunLanding';
import { useIsCompactDesktop, useIsMobile } from '../hooks/useIsMobile';
import { useOpenedOnce } from '../hooks/useOpenedOnce';
import { usePlayerStationNowPlaying } from '../hooks/useStationNowPlaying';
import { useStudioShellScrollRestore } from '../hooks/useStudioShellScrollRestore';
import { useWarnBeforeLeavingWhilePlaying } from '../hooks/useWarnBeforeLeavingWhilePlaying';
import { isAnonymousRouteAllowed } from '../layout/anonymousRoutes';
import {
  isFullBleedRoute,
  MAIN_CONTENT_PADDING,
  MAIN_PANE_INSET,
  MAIN_SCROLL_BOTTOM_INSET,
  MAIN_SCROLLPORT_SHADOW_ROOM,
} from '../layout/contentPadding';
import { hasStudioAccess } from '../lib/accountRoles';
import { isAudioEditorPath } from '../lib/audioEditorPath';
import { artistSubdomainLabel } from '../lib/channelSubdomain';
import { cn } from '../lib/cn';
import {
  deferOnboardingPrompt,
  hasDeferredOnboardingPrompt,
  hasSeenOnboarding,
  markOnboardingSeen,
} from '../lib/onboardingPrompt';
import { takeListenerSignup } from '../lib/pendingArtistKind';
import {
  playbackDocumentTitle,
  setPlaybackDocumentTitle,
  syncDocumentMetadata,
} from '../lib/seo';
import { spaceActivatesTarget } from '../lib/spaceActivatesTarget';
import { useRouteContentKey } from '../lib/useRouteContentKey';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { useChannelSetupModalStore } from '../stores/channelSetupModalStore';
import { useLayoutStore } from '../stores/layoutStore';
import { usePlaybackPrefsStore } from '../stores/playbackPrefsStore';
import { playableFromQueueItem, usePlayerStore } from '../stores/playerStore';
import { useSettingsModalStore } from '../stores/settingsModalStore';
import { useStudioPreviewStore } from '../stores/studioPreviewStore';
import { useTourStore } from '../stores/tourStore';
import { AmbientBackground } from './AmbientBackground';
import { AppSidebarNav } from './AppSidebarNav';
import { AppTopNav } from './AppTopNav';
import { ArtistSiteHeader } from './ArtistSiteHeader';
import { AudioEngine } from './AudioEngine';
import { ConnectedPlayerBar } from './ConnectedPlayerBar';
import { ConnectedStatusBar } from './ConnectedStatusBar';
import { DesktopOfflineBanner } from './DesktopOfflineBanner';
import { HearthisEmbedHostProvider } from './HearthisEmbedHost';
import { ListenHeartbeat } from './ListenHeartbeat';
import { LiveTranslation } from './LiveTranslation';
import { MobileBottomNav, MobileDrawer } from './MobileChrome';
import { NotificationToasts } from './NotificationToasts';
import { OAuthReturnHandler } from './OAuthReturnHandler';
import { RouteChunkSkeleton } from './PageStates';
import { RightRailHeaderActions } from './RightRailHeaderActions';
import { RightRailPanel } from './RightRailPanel';
import { SidebarQueuePanel } from './SidebarQueuePanel';
import { MAIN_CONTENT_ID, SkipToContent } from './SkipToContent';
import { getStudioPrimaryRoute, StudioNav } from './StudioNav';
import { useArtistSiteChrome } from './useArtistSiteChrome';

/** Show the top progress strip sooner than a full second so slow lazy chunks
 * feel acknowledged; still delayed so fast navigations stay clean. */
const LOADING_BAR_DELAY_MS = 180;

const ChannelSetupDialog = lazy(() =>
  Promise.all([import('./ChannelSetupDialog'), loadChannelNamespace()]).then(
    ([m]) => ({
      default: m.ChannelSetupDialog,
    }),
  ),
);
const ConnectedSettingsModal = lazy(() =>
  Promise.all([
    import('./ConnectedSettingsModal'),
    loadSettingsNamespace(),
    loadChannelNamespace(),
  ]).then(([m]) => ({
    default: m.ConnectedSettingsModal,
  })),
);
const AuthDialog = lazy(() =>
  import('./AuthDialog').then((m) => ({ default: m.AuthDialog })),
);
const PageTourSpotlight = lazy(() =>
  Promise.all([import('./PageTourSpotlight'), loadSettingsNamespace()]).then(
    ([m]) => ({
      default: m.PageTourSpotlight,
    }),
  ),
);
const FullScreenPlayer = lazy(() =>
  import('./FullScreenPlayer').then((m) => ({
    default: m.FullScreenPlayer,
  })),
);

/** Settings and channel setup pull large editors (channel designer, every
 * settings panel); sign-in and the page tour are never on screen at first
 * paint. All load on first open rather than with the shell. */
function DeferredDialogs() {
  const settingsOpened = useOpenedOnce(
    useSettingsModalStore((state) => state.isOpen),
  );
  const channelSetupOpened = useOpenedOnce(
    useChannelSetupModalStore((state) => state.isOpen),
  );
  const authOpened = useOpenedOnce(useAuthModalStore((state) => state.isOpen));
  const tourOpened = useOpenedOnce(useTourStore((state) => state.open));
  return (
    <>
      {authOpened && (
        <Suspense fallback={null}>
          <AuthDialog />
        </Suspense>
      )}
      {tourOpened && (
        <Suspense fallback={null}>
          <PageTourSpotlight />
        </Suspense>
      )}
      {channelSetupOpened && (
        <Suspense fallback={null}>
          <ChannelSetupDialog />
        </Suspense>
      )}
      {settingsOpened && (
        <Suspense fallback={null}>
          <ConnectedSettingsModal />
        </Suspense>
      )}
    </>
  );
}

/** Now-playing takeover (visualizer + large artwork) — stay mounted after the
 * first open so the close animation can finish, same as DeferredDialogs. */
function DeferredFullScreenPlayer({ open }: { open: boolean }) {
  const opened = useOpenedOnce(open);
  const titleTransition = usePlaybackPrefsStore(
    (s) => s.fullPlayerTitleTransition,
  );
  if (!opened) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <FullScreenPlayer titleTransition={titleTransition} />
    </Suspense>
  );
}

function RouteContent({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation('web');
  const isPending = useRouterState({
    select: (state) => state.status === 'pending',
  });
  const [showLoadingBar, setShowLoadingBar] = useState(false);

  useEffect(() => {
    if (!isPending) {
      setShowLoadingBar(false);
      return;
    }

    const timeoutId = window.setTimeout(
      () => setShowLoadingBar(true),
      LOADING_BAR_DELAY_MS,
    );
    return () => window.clearTimeout(timeoutId);
  }, [isPending]);

  return (
    <div className="relative h-full min-h-0">
      <div className="h-full">{children}</div>
      {showLoadingBar ? (
        <div
          className="tahti-route-loading-bar pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5"
          role="progressbar"
          aria-label={t('appShellText.loadingPageContent')}
        />
      ) : null}
    </div>
  );
}

export function AppShell() {
  const { t } = useTranslation('web');
  const isMobile = useIsMobile();
  // On phones the content area scrolls, so the top bar follows its scroll.
  const topBarHidden = useAutoHideTopBar(MAIN_CONTENT_ID, isMobile);
  const isCompactDesktop = useIsCompactDesktop();
  // Scoped selectors, not the whole store: layoutStore also carries chat
  // context and (during a sidebar resize drag) leftWidth/rightWidth update
  // on every mousemove -- a single unselected useLayoutStore() call would
  // re-render this entire shell, including the routed content tree, on
  // every one of those ticks.
  useWarnBeforeLeavingWhilePlaying();
  const leftCollapsed = useLayoutStore((s) => s.leftCollapsed);
  const rightCollapsed = useLayoutStore((s) => s.rightCollapsed);
  const leftWidth = useLayoutStore((s) => s.leftWidth);
  const rightWidth = useLayoutStore((s) => s.rightWidth);
  const toggleLeft = useLayoutStore((s) => s.toggleLeft);
  const setLeftCollapsed = useLayoutStore((s) => s.setLeftCollapsed);
  const toggleRight = useLayoutStore((s) => s.toggleRight);
  const setLeftWidth = useLayoutStore((s) => s.setLeftWidth);
  const setRightWidth = useLayoutStore((s) => s.setRightWidth);
  const setRightCollapsed = useLayoutStore((s) => s.setRightCollapsed);
  const fullScreenPlayerOpen = useLayoutStore((s) => s.fullScreenPlayerOpen);
  const setFullScreenPlayerOpen = useLayoutStore(
    (s) => s.setFullScreenPlayerOpen,
  );
  const refresh = useAuthStore((s) => s.refresh);
  const userId = useAuthStore((s) => s.user?.id);
  const routeContentKey = useRouteContentKey(userId);
  const authHydrated = useAuthStore((s) => s.hydrated);
  const studioPreviewActive = useStudioPreviewStore((s) => s.active);
  const exitStudioPreview = useStudioPreviewStore((s) => s.exit);
  const studioAccess =
    useAuthStore((s) => hasStudioAccess(s.user)) ||
    (!userId && studioPreviewActive);
  const openAuth = useAuthModalStore((s) => s.open);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    if (!studioPreviewActive) {
      return;
    }
    if (userId || !pathname.startsWith('/studio')) {
      exitStudioPreview();
    }
  }, [exitStudioPreview, pathname, studioPreviewActive, userId]);
  useEffect(() => {
    const label = artistSubdomainLabel(window.location.hostname);
    if (!label) {
      return;
    }
    const home =
      new URLSearchParams(window.location.search).get('home') === '1';
    if (!home && (pathname === '/' || pathname === '')) {
      void navigate({
        to: '/u/$username',
        params: { username: label },
        replace: true,
      });
    }
  }, [navigate, pathname]);
  const {
    artistSite,
    channel: artistChannel,
    theme: siteTheme,
    hideSidebar: hideArtistSidebar,
    hideBottomBar: hideSiteBottomBar,
    showRightRail,
  } = useArtistSiteChrome(pathname);
  const hideSiteSidebar = hideArtistSidebar;
  const navigationLocation = useRouterState({
    select: (state) => state.location.pathname + state.location.searchStr,
  });
  // High-frequency in-section navigation: skips the remount-driven
  // transition so clicking around doesn't flicker or feel delayed. Covers
  // Studio/Admin/Library plus the Listen tabs (Listen/Feed/History),
  // which all re-declare the same persistent chrome per click.
  const fastNavigationRoute =
    /^\/(studio|admin|library|messages|chat)(\/|$)/.test(pathname) ||
    /^\/$|^\/listen(?:\/|$)/.test(pathname) ||
    pathname === '/favorites';
  const fullBleedRoute = isFullBleedRoute(pathname);
  const currentTrackId = usePlayerStore((state) => state.currentId);
  const playerQueue = usePlayerStore((state) => state.queue);
  const playerStatus = usePlayerStore((state) => state.status);
  const isLivePlayback = usePlayerStore((state) => state.isLive);
  const toggleTour = useTourStore((state) => state.toggle);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const bottomQueueOpen = useLayoutStore((s) => s.bottomQueueOpen);
  const setBottomQueueOpen = useLayoutStore((s) => s.setBottomQueueOpen);
  const previousEditorSidebarState = useRef<boolean | null>(null);
  const isAudioEditorRoute = isAudioEditorPath(pathname);
  const anonymousRouteBlocked =
    authHydrated && !userId && !isAnonymousRouteAllowed(pathname);

  useEffect(() => {
    void startAuthSession();
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!anonymousRouteBlocked) {
      return;
    }
    openAuth('login');
  }, [anonymousRouteBlocked, openAuth]);

  useEffect(() => {
    syncDocumentMetadata(pathname);
  }, [pathname]);

  useStudioShellScrollRestore(navigationLocation);
  useFirstRunLanding();

  useEffect(() => {
    if (isAudioEditorRoute) {
      if (previousEditorSidebarState.current === null) {
        previousEditorSidebarState.current = leftCollapsed;
        if (!leftCollapsed) {
          setLeftCollapsed(true);
        }
      }
      return;
    }

    if (previousEditorSidebarState.current !== null) {
      setLeftCollapsed(previousEditorSidebarState.current);
      previousEditorSidebarState.current = null;
    }
  }, [isAudioEditorRoute, leftCollapsed, setLeftCollapsed]);

  const currentItem = playerQueue.find((item) => item.id === currentTrackId);
  const currentPlayable = currentItem
    ? playableFromQueueItem(currentItem)
    : null;
  const stationNowPlaying = usePlayerStationNowPlaying(currentPlayable);
  const playbackTitle =
    isLivePlayback &&
    (playerStatus === 'playing' || playerStatus === 'loading') &&
    currentItem
      ? playbackDocumentTitle(
          stationNowPlaying?.title ?? currentItem.track.title,
          stationNowPlaying?.artist ??
            currentItem.track.artists
              .map((entry) => entry.name)
              .filter(Boolean)
              .join(', '),
        )
      : null;

  useEffect(() => {
    setPlaybackDocumentTitle(playbackTitle);
  }, [playbackTitle]);

  // Offer onboarding via a dismissible toast instead of forcing a redirect.
  // At most once per browser session (sessionStorage), even if the toast
  // times out without a click. "Not now" also permanently marks it seen
  // (localStorage), same as OnboardingView's "Skip for now". Screenshot /
  // e2e drivers should call markOnboardingSeen after sign-in (see
  // e2e/real-user-journeys.spec.ts signIn helper) so the toast never covers UI.
  useEffect(() => {
    if (userId && takeListenerSignup(useAuthStore.getState().user ?? {})) {
      markOnboardingSeen(userId);
      return;
    }
    if (
      !userId ||
      pathname === '/onboarding' ||
      hasSeenOnboarding(userId) ||
      hasDeferredOnboardingPrompt(userId)
    ) {
      return;
    }
    deferOnboardingPrompt(userId);
    toast(<LiveTranslation i18nKey="batch52.finishProfile" />, {
      description: <LiveTranslation i18nKey="appShell.aFewQuickStepsTo" />,
      duration: 8_000,
      action: {
        label: <LiveTranslation i18nKey="appShell.setUpProfile" />,
        onClick: () => void navigate({ to: '/onboarding' }),
      },
      cancel: {
        label: <LiveTranslation i18nKey="appShell.notNow" />,
        onClick: () => markOnboardingSeen(userId),
      },
    });
    // Fire once per signed-in user id for this mount cycle; sessionStorage
    // blocks re-offers after reload within the same browser session.
  }, [userId]);

  useEffect(() => {
    if (!isMobile) {
      return;
    }
    setRightCollapsed(true);
  }, [isMobile, setRightCollapsed]);

  // Between the mobile cutoff and ~1100px, the three-pane shell's default
  // fixed sidebar widths (220px left + 340px right) leave too little room
  // for main content -- as little as 144px at 768px, a common tablet-portrait
  // width. Collapse both sidebars there, same one-directional pattern as the
  // mobile right-rail collapse above: force collapsed on entry, never force
  // an expand, so a manual toggle at a wider viewport is still respected.
  useEffect(() => {
    if (!isCompactDesktop) {
      return;
    }
    setLeftCollapsed(true);
    setRightCollapsed(true);
  }, [isCompactDesktop, setLeftCollapsed, setRightCollapsed]);

  // Empty queue takes ~25% of a 1440 px Studio/Library layout; collapse the
  // rail automatically when the last item leaves (user can still reopen it).
  useEffect(() => {
    if (playerQueue.length > 0) {
      return;
    }
    setRightCollapsed(true);
  }, [playerQueue.length, setRightCollapsed]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const isEditing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable);
      if (isEditing) {
        return;
      }

      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        const byCode: Record<
          string,
          '/' | '/radio' | '/discover' | '/library' | '/studio'
        > = {
          Digit1: '/',
          Digit2: '/radio',
          Digit3: '/discover',
          Digit4: '/library',
          Digit5: '/studio',
          Numpad1: '/',
          Numpad2: '/radio',
          Numpad3: '/discover',
          Numpad4: '/library',
          Numpad5: '/studio',
        };
        const byKey: Record<
          string,
          '/' | '/radio' | '/discover' | '/library' | '/studio'
        > = {
          '1': '/',
          '2': '/radio',
          '3': '/discover',
          '4': '/library',
          '5': '/studio',
        };
        const destination = byCode[event.code] ?? byKey[event.key];
        if (destination) {
          event.preventDefault();
          void navigate({ to: destination });
        }
        return;
      }

      if (
        event.code === 'Space' &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        currentTrackId &&
        !spaceActivatesTarget(target)
      ) {
        event.preventDefault();
        const player = usePlayerStore.getState();
        player.setStatus(
          player.status === 'playing' || player.status === 'loading'
            ? 'paused'
            : 'playing',
        );
        return;
      }

      if (
        event.code === 'KeyV' &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        currentTrackId
      ) {
        event.preventDefault();
        setFullScreenPlayerOpen(!fullScreenPlayerOpen);
        return;
      }

      if (
        (event.code === 'ArrowLeft' || event.code === 'ArrowRight') &&
        event.shiftKey &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        currentTrackId
      ) {
        event.preventDefault();
        const { skipSeconds } = usePlaybackPrefsStore.getState();
        usePlayerStore
          .getState()
          .seekBy(event.code === 'ArrowLeft' ? -skipSeconds : skipSeconds);
        return;
      }

      if (
        event.code === 'KeyH' &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey
      ) {
        event.preventDefault();
        toggleTour();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [
    currentTrackId,
    fullScreenPlayerOpen,
    navigate,
    setFullScreenPlayerOpen,
    toggleTour,
  ]);

  return (
    <HearthisEmbedHostProvider>
      <PlayerShell
        data-testid="listen-shell"
        style={siteTheme}
        className={isMobile ? 'tahti-mobile-shell' : undefined}
      >
        <SkipToContent />
        {!fullScreenPlayerOpen && artistSite && (
          <ArtistSiteHeader
            onOpenMenu={
              isMobile && !hideSiteSidebar
                ? () => setMobileNavOpen(true)
                : undefined
            }
            menuLabel={t('nav.openMenu')}
            hidden={artistChannel?.showSiteHeader === false}
            title={artistChannel?.topBarText}
            artistName={artistChannel?.user.displayName}
            colorScheme={artistChannel?.colorScheme}
          />
        )}
        {!fullScreenPlayerOpen && !artistSite && (
          <AppTopNav collapsed={topBarHidden} />
        )}
        {!fullScreenPlayerOpen && !artistSite && <DesktopOfflineBanner />}
        <AmbientBackground />
        <NotificationToasts />

        <AudioEngine />
        <ListenHeartbeat />

        {isMobile ? (
          <div className="tahti-ambient-surface bg-background relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <main
              id={MAIN_CONTENT_ID}
              tabIndex={-1}
              className={cn(
                'focus-visible:ring-primary min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-inset',
                MAIN_CONTENT_PADDING,
              )}
              data-studio-shell
            >
              {studioAccess && getStudioPrimaryRoute(pathname) ? (
                <StudioNav current={navigationLocation} />
              ) : null}
              <RouteContent>
                <Suspense fallback={<RouteChunkSkeleton />}>
                  <RouteTransition
                    key={routeContentKey}
                    fast={fastNavigationRoute}
                  />
                </Suspense>
              </RouteContent>
            </main>
            {!fullScreenPlayerOpen && !hideSiteBottomBar && (
              <ConnectedPlayerBar />
            )}
            {!hideSiteBottomBar && (
              <MobileBottomNav
                onOpenMore={() => setMobileNavOpen(true)}
                moreOpen={mobileNavOpen}
              />
            )}
          </div>
        ) : (
          <PlayerWorkspace className="tahti-ambient-surface">
            {!hideSiteSidebar && (
              <PlayerWorkspace.LeftSidebar
                width={leftWidth}
                isCollapsed={leftCollapsed}
                onWidthChange={setLeftWidth}
                onToggle={toggleLeft}
              >
                <AppSidebarNav compact={leftCollapsed} />
              </PlayerWorkspace.LeftSidebar>
            )}

            {/*
            Padding lives on Main (outside the scrollport) so titles keep
            breathing room from the pane edge while content scrolls.
          */}
            <PlayerWorkspace.Main
              className={cn(
                'tahti-ambient-surface min-h-0 min-w-0 overflow-hidden',
                !fullBleedRoute &&
                  cn('tahti-content-pane m-2 md:m-3', MAIN_PANE_INSET),
              )}
            >
              <div
                id={MAIN_CONTENT_ID}
                tabIndex={-1}
                className={cn(
                  'focus-visible:ring-primary h-full min-w-0 overflow-x-hidden overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-inset',
                  fullBleedRoute
                    ? MAIN_CONTENT_PADDING
                    : cn(MAIN_SCROLLPORT_SHADOW_ROOM, MAIN_SCROLL_BOTTOM_INSET),
                )}
                data-studio-shell
              >
                {studioAccess && getStudioPrimaryRoute(pathname) ? (
                  <StudioNav current={navigationLocation} />
                ) : null}
                <RouteContent>
                  <Suspense fallback={<RouteChunkSkeleton />}>
                    <RouteTransition
                      key={routeContentKey}
                      fast={fastNavigationRoute}
                    />
                  </Suspense>
                </RouteContent>
              </div>
            </PlayerWorkspace.Main>

            {userId && showRightRail && (
              <PlayerWorkspace.RightSidebar
                width={rightWidth}
                isCollapsed={rightCollapsed}
                onWidthChange={setRightWidth}
                onToggle={toggleRight}
                headerActions={<RightRailHeaderActions />}
              >
                <RightRailPanel isCollapsed={rightCollapsed} />
              </PlayerWorkspace.RightSidebar>
            )}
          </PlayerWorkspace>
        )}

        {!isMobile && !fullScreenPlayerOpen && !hideSiteBottomBar && (
          <ConnectedPlayerBar />
        )}
        {!isMobile && !hideSiteBottomBar && <ConnectedStatusBar />}
        <DeferredFullScreenPlayer open={fullScreenPlayerOpen} />
        <OAuthReturnHandler />
        <DeferredDialogs />
        <Toaster position="bottom-right" richColors closeButton />

        <MobileDrawer
          open={mobileNavOpen}
          title={t('nav.navigate')}
          side="left"
          onClose={() => setMobileNavOpen(false)}
        >
          <div
            className="flex flex-col gap-1"
            onClick={() => setMobileNavOpen(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                setMobileNavOpen(false);
              }
            }}
            role="presentation"
          >
            <AppSidebarNav compact={false} />
          </div>
        </MobileDrawer>

        <MobileDrawer
          open={bottomQueueOpen}
          title={t('nav.queue')}
          fullScreen
          onClose={() => setBottomQueueOpen(false)}
        >
          <SidebarQueuePanel />
        </MobileDrawer>
      </PlayerShell>
    </HearthisEmbedHostProvider>
  );
}
