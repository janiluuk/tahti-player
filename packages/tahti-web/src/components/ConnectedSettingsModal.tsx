import { useNavigate, useRouterState } from '@tanstack/react-router';
import { BookOpenIcon, GithubIcon, LogInIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, ExternalLink, SettingsPanel, Tooltip } from '@tahti-player/ui';

import { getNativeLibrary } from '../lib/nativeLibrary';
import { buildSettingsPath } from '../lib/settingsUrl';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { useSettingsModalStore } from '../stores/settingsModalStore';
import {
  fallbackSettingsSection,
  isSettingsSectionAvailable,
  SETTINGS_GROUP_LABEL_KEYS,
  settingsNavFor,
  type SettingsSectionId,
} from '../views/settings/settingsNav';
import { SettingsSectionBody } from '../views/settings/SettingsPanels';
import { SidebarBuildInfo } from './SidebarBuildInfo';

/** Canonical Tahti Player repository. */
const GITHUB_REPO_URL = 'https://github.com/janiluuk/tahti-player';
/** Public Scalar/OpenAPI docs (packages/tahti-web/README.md). */
const API_DOCS_URL = 'https://api.tahti.live/api';
const DISCORD_URL = 'https://discord.gg/M6K43kbMa';

const footerIconLinkClass =
  'text-foreground-secondary hover:text-foreground hover:bg-background-secondary inline-flex size-9 items-center justify-center rounded-md transition-colors';

/** Lucide has no Discord glyph — same hand-drawn-brand-mark pattern as
 * `SourceServiceIcon.tsx` for services outside its icon set. */
function DiscordIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden
      fill="currentColor"
    >
      <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1568 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
    </svg>
  );
}

/** Nuclear SettingsPanel modal wrapping Tahti settings sections. */
export function ConnectedSettingsModal() {
  const { t } = useTranslation('web');
  const navigate = useNavigate();
  const locationHref = useRouterState({
    select: (state) => state.location.pathname + state.location.searchStr,
  });
  const isOpen = useSettingsModalStore((s) => s.isOpen);
  const close = useSettingsModalStore((s) => s.close);
  const clearDismissRouteOpen = useSettingsModalStore(
    (s) => s.clearDismissRouteOpen,
  );
  const activeTab = useSettingsModalStore((s) => s.activeTab);
  const setActiveTab = useSettingsModalStore((s) => s.setActiveTab);
  const openedToSection = useSettingsModalStore((s) => s.openedToSection);
  const artistSection = useSettingsModalStore((s) => s.artistSection);
  const accountSection = useSettingsModalStore((s) => s.accountSection);
  const securitySection = useSettingsModalStore((s) => s.securitySection);
  const notificationsSection = useSettingsModalStore(
    (s) => s.notificationsSection,
  );
  const playbackSection = useSettingsModalStore((s) => s.playbackSection);
  const pluginCategory = useSettingsModalStore((s) => s.pluginCategory);
  const user = useAuthStore((s) => s.user);
  const openAuth = useAuthModalStore((s) => s.open);
  const signedIn = Boolean(user);
  const returnPathRef = useRef<string | null>(null);

  const hasChannel = Boolean(user?.channel);

  const audience = {
    signedIn,
    hasChannel,
    desktopLibrary: Boolean(getNativeLibrary()?.itunesImport),
  };
  const nav = settingsNavFor(audience);
  const available = isSettingsSectionAvailable(activeTab, audience);
  const fallbackTab = fallbackSettingsSection(audience);

  useEffect(() => {
    if (isOpen && !available) {
      setActiveTab(fallbackTab);
    }
  }, [available, fallbackTab, isOpen, setActiveTab]);

  const resolvedTab = available ? activeTab : fallbackTab;

  useEffect(() => {
    if (!locationHref.startsWith('/settings')) {
      clearDismissRouteOpen();
    }
  }, [clearDismissRouteOpen, locationHref]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    // Close sets dismissRouteOpen before navigation leaves /settings; do not
    // push a settings URL again or the route effect re-opens the modal.
    if (useSettingsModalStore.getState().dismissRouteOpen) {
      return;
    }
    const path = buildSettingsPath({
      section: resolvedTab,
      artistSection,
      accountSection,
      securitySection,
      notificationsSection,
      playbackSection,
      pluginCategory,
    });
    if (!locationHref.startsWith('/settings')) {
      returnPathRef.current = locationHref;
    }
    if (locationHref !== path) {
      void navigate({ href: path, replace: true });
    }
  }, [
    accountSection,
    artistSection,
    isOpen,
    locationHref,
    navigate,
    notificationsSection,
    playbackSection,
    pluginCategory,
    resolvedTab,
    securitySection,
  ]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const frame = window.requestAnimationFrame(() => {
      document
        .querySelector('[data-settings-panel-content]')
        ?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, resolvedTab]);

  const handleClose = () => {
    const onSettingsRoute = locationHref.startsWith('/settings');
    const returnTo = returnPathRef.current;
    returnPathRef.current = null;
    close();
    if (!onSettingsRoute) {
      return;
    }
    // Prefer a real non-settings destination. history.back() can land on
    // another /settings URL and fight dismissRouteOpen on slow navigations.
    if (returnTo && !returnTo.startsWith('/settings')) {
      void navigate({ href: returnTo, replace: true });
      return;
    }
    void navigate({ to: '/', replace: true });
  };

  const tabs = nav.map((item) => {
    const Icon = item.Icon;
    return {
      id: item.id,
      label: t(item.labelKey),
      icon: <Icon size={16} className={item.iconClassName} />,
      group: t(SETTINGS_GROUP_LABEL_KEYS[item.group]),
      // Settings dialog is p-0; pad sections. `min-w-0` + slightly tighter
      // mobile padding keep wide Add-ons / Themes bodies inside the pane.
      content: () => (
        <div
          className={`min-w-0 p-4 md:p-6 lg:p-8`}
          data-settings-panel-content
        >
          <SettingsSectionBody section={item.id} />
        </div>
      ),
    };
  });

  return (
    <SettingsPanel
      isOpen={isOpen}
      onClose={handleClose}
      tabs={tabs}
      activeTab={resolvedTab}
      onTabChange={(tabId) => setActiveTab(tabId as SettingsSectionId)}
      startOnContent={openedToSection}
      navFooter={
        <div className="flex flex-col gap-2">
          {!signedIn ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => openAuth('login')}
            >
              <LogInIcon size={14} aria-hidden />
              <span className="ml-1.5">{t('settings.logIn')}</span>
            </Button>
          ) : null}
          <div className="border-border flex flex-col gap-2 border-t pt-2">
            <div className="flex items-center justify-center gap-1">
              <Tooltip content={t('settings.github')} side="top">
                <ExternalLink
                  href={GITHUB_REPO_URL}
                  className={footerIconLinkClass}
                  aria-label={t('settings.github')}
                >
                  <GithubIcon size={18} aria-hidden />
                </ExternalLink>
              </Tooltip>
              <Tooltip content={t('settings.discord')} side="top">
                <ExternalLink
                  href={DISCORD_URL}
                  className={footerIconLinkClass}
                  aria-label={t('settings.discord')}
                >
                  <DiscordIcon size={18} />
                </ExternalLink>
              </Tooltip>
              <Tooltip content={t('settings.apiDocs')} side="top">
                <ExternalLink
                  href={API_DOCS_URL}
                  className={footerIconLinkClass}
                  aria-label={t('settings.apiDocs')}
                >
                  <BookOpenIcon size={18} aria-hidden />
                </ExternalLink>
              </Tooltip>
            </div>
            <SidebarBuildInfo />
          </div>
        </div>
      }
    />
  );
}
