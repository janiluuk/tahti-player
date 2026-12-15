import { useRouterState } from '@tanstack/react-router';
import { ArrowLeftIcon, LayoutGridIcon } from 'lucide-react';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import { ButtonLink, NavLinks, SidebarNavigationItem } from '@tahti-player/ui';

import { matchesSectionRoute } from '../lib/sectionNavigation';
import {
  CHANNEL_SUBNAV_ITEMS,
  PROFILE_SUBNAV_ITEMS,
} from '../lib/studioSectionCopy';

type StudioSubmenuItem = {
  to: string;
  labelKey: (typeof SUBMENUS)[keyof typeof SUBMENUS][number]['labelKey'];
};

const PRIMARY = [
  {
    to: '/studio',
    labelKey: 'nav.studio',
    descriptionKey: 'studio.studioDescription',
    icon: <LayoutGridIcon size={16} aria-hidden />,
  },
] as const;

export const SUBMENUS = {
  '/studio': [
    { to: '/studio', labelKey: 'studio.home' },
    { to: '/studio/sounds', labelKey: 'studio.music' },
    { to: '/studio/broadcast', labelKey: 'studio.goLive' },
    { to: '/studio/channel', labelKey: 'studio.channel' },
    { to: '/studio/fans', labelKey: 'studio.fans' },
    { to: '/studio/stats', labelKey: 'studio.stats' },
    { to: '/studio/profile', labelKey: 'studio.profile' },
  ],
} as const;

/** The artist's catalog is one job (publish music). One Studio "Music" tab
 * stays lit; its pages live in `CatalogSubNav`. */
export const CATALOG_SUBNAV_ITEMS = [
  { to: '/studio/sounds', labelKey: 'studio.tracks' as const },
  { to: '/studio/releases', labelKey: 'studio.releases' as const },
  { to: '/studio/collections', labelKey: 'studio.collections' as const },
  { to: '/studio/distribution', labelKey: 'studio.distribution' as const },
  { to: '/studio/editor', labelKey: 'studio.editor' as const },
  { to: '/studio/groups', labelKey: 'studio.groups' as const },
] as const;

export const BROADCAST_SUBNAV_ITEMS = [
  { to: '/studio/go-live', labelKey: 'studio.onAir' as const },
  { to: '/studio/schedule', labelKey: 'studio.schedule' as const },
  { to: '/studio/shows', labelKey: 'studio.shows' as const },
] as const;

const pathMatches = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

const SECTION_PREFIXES: Record<string, readonly string[]> = {
  '/studio': [
    '/studio',
    '/studio/stats',
    '/studio/insights',
    '/studio/fans',
    '/studio/appeals',
    '/studio/mail',
    '/studio/updates',
    '/studio/audience',
    '/studio/revenue',
    '/studio/stripe',
    '/studio/profile',
    '/studio/releases',
    '/studio/sounds',
    '/studio/collections',
    '/studio/upload',
    '/studio/smartlinks',
    '/studio/distribution',
    '/studio/editor',
    '/studio/groups',
    '/studio/mastering',
    '/studio/setup-channel',
    '/studio/recordings',
    '/studio/broadcast',
    '/studio/go-live',
    '/studio/info',
    '/studio/schedule',
    '/studio/events',
    '/studio/listening-parties',
    '/studio/shows',
    '/studio/channel',
  ],
};

const isActive = (current: string | undefined, to: string) => {
  if (!current) {
    return false;
  }
  const pathname = current.split('?')[0];
  if (to === '/studio') {
    return (
      pathname === '/studio' ||
      matchesSectionRoute(
        pathname,
        SECTION_PREFIXES[to].filter((prefix) => prefix !== '/studio'),
      )
    );
  }
  return matchesSectionRoute(pathname, SECTION_PREFIXES[to] ?? [to]);
};

export const getStudioPrimaryRoute = (current: string | undefined) =>
  PRIMARY.find((item) => isActive(current, item.to))?.to ?? null;

export function getStudioSubmenuItems(
  section: keyof typeof SUBMENUS,
): StudioSubmenuItem[] {
  return [...SUBMENUS[section]];
}

export const isSubmenuActive = (current: string | undefined, to: string) => {
  const pathname = current?.split('?')[0];
  if (to === '/studio/broadcast') {
    return (
      pathname === '/studio/broadcast' ||
      pathname === '/studio/go-live' ||
      pathname === '/studio/info' ||
      pathname === '/studio/schedule' ||
      pathname === '/studio/events' ||
      pathname?.startsWith('/studio/events/') === true ||
      pathname === '/studio/listening-parties' ||
      pathname?.startsWith('/studio/listening-parties/') === true ||
      pathname === '/studio/shows' ||
      pathname?.startsWith('/studio/shows/') === true ||
      pathname === '/studio/recordings'
    );
  }
  if (to === '/studio/fans') {
    return isStudioFansGroup(current);
  }
  if (to === '/studio/stats') {
    return (
      pathname === '/studio/stats' ||
      pathname?.startsWith('/studio/stats/') === true ||
      pathname === '/studio/insights' ||
      pathname?.startsWith('/studio/insights/') === true
    );
  }
  if (to === '/studio/sounds') {
    return isStudioCatalogGroup(current);
  }
  return to.includes('?')
    ? current === to
    : to === '/studio'
      ? pathname === to
      : pathname === to || pathname?.startsWith(`${to}/`) === true;
};

export function isStudioBroadcastGroup(current: string | undefined): boolean {
  const pathname = current?.split('?')[0] ?? '';
  return (
    pathname === '/studio/broadcast' ||
    pathname === '/studio/go-live' ||
    pathname === '/studio/info' ||
    pathname === '/studio/schedule' ||
    pathname === '/studio/events' ||
    pathname.startsWith('/studio/events/') ||
    pathname === '/studio/listening-parties' ||
    pathname.startsWith('/studio/listening-parties/') ||
    pathname === '/studio/shows' ||
    pathname.startsWith('/studio/shows/') ||
    pathname === '/studio/recordings'
  );
}

export function isStudioChannelGroup(current: string | undefined): boolean {
  return pathMatches(current?.split('?')[0] ?? '', '/studio/channel');
}

export function isStudioProfileGroup(current: string | undefined): boolean {
  return pathMatches(current?.split('?')[0] ?? '', '/studio/profile');
}

function SectionSubNav({
  current,
  items,
  label,
}: {
  current?: string;
  items: readonly { to: string; labelKey: ParseKeys<'web'> }[];
  label: string;
}) {
  const { t } = useTranslation('web');
  const pathname = current?.split('?')[0] ?? '';
  return (
    <NavLinks
      variant="fill"
      aria-label={label}
      items={items.map((item) => ({
        id: item.to,
        to: item.to,
        label: t(item.labelKey),
        active:
          pathMatches(pathname, item.to) ||
          (item.to === '/studio/channel/settings' &&
            pathname === '/studio/channel/clips'),
      }))}
    />
  );
}

export function ChannelSubNav({ current }: { current?: string }) {
  const { t } = useTranslation('web');
  return (
    <SectionSubNav
      current={current}
      items={CHANNEL_SUBNAV_ITEMS}
      label={t('studioNavText.channelPages')}
    />
  );
}

export function ProfileSubNav({ current }: { current?: string }) {
  const { t } = useTranslation('web');
  return (
    <SectionSubNav
      current={current}
      items={PROFILE_SUBNAV_ITEMS}
      label={t('studioNavText.profilePages')}
    />
  );
}

const CATALOG_PREFIXES = [
  '/studio/releases',
  '/studio/sounds',
  '/studio/collections',
  '/studio/upload',
  '/studio/smartlinks',
  '/studio/distribution',
  '/studio/editor',
  '/studio/groups',
  '/studio/mastering',
] as const;

export function isStudioCatalogGroup(current: string | undefined): boolean {
  const pathname = current?.split('?')[0] ?? '';
  return CATALOG_PREFIXES.some((prefix) => pathMatches(pathname, prefix));
}

export const isCatalogSubnavActive = (
  current: string | undefined,
  to: string,
) => {
  const pathname = current?.split('?')[0] ?? '';
  if (to === '/studio/releases') {
    return pathMatches(pathname, '/studio/releases');
  }
  if (to === '/studio/distribution') {
    return pathMatches(pathname, '/studio/distribution');
  }
  if (to === '/studio/editor') {
    return (
      pathMatches(pathname, '/studio/editor') ||
      pathMatches(pathname, '/studio/mastering')
    );
  }
  if (to === '/studio/sounds') {
    return (
      pathMatches(pathname, '/studio/sounds') ||
      pathMatches(pathname, '/studio/upload')
    );
  }
  return pathMatches(pathname, to);
};

export function CatalogSubNav({ current }: { current?: string }) {
  const { t } = useTranslation('web');
  const selected =
    CATALOG_SUBNAV_ITEMS.find((item) => isCatalogSubnavActive(current, item.to))
      ?.to ?? CATALOG_SUBNAV_ITEMS[0].to;
  return (
    <NavLinks
      variant="fill"
      aria-label={t('studioNavText.musicPages')}
      items={CATALOG_SUBNAV_ITEMS.map((item) => ({
        id: item.to,
        to: item.to,
        label: t(item.labelKey),
        active: item.to === selected,
      }))}
    />
  );
}

export const isBroadcastSubnavActive = (
  current: string | undefined,
  to: string,
) => {
  const pathname = current?.split('?')[0] ?? '';
  if (to === '/studio/go-live') {
    return pathname === '/studio/go-live' || pathname === '/studio/info';
  }
  if (to === '/studio/schedule') {
    return (
      pathname === '/studio/schedule' ||
      pathMatches(pathname, '/studio/events') ||
      pathMatches(pathname, '/studio/listening-parties')
    );
  }
  return pathMatches(pathname, to);
};

export function BroadcastSubNav({ current }: { current?: string }) {
  const { t } = useTranslation('web');
  return (
    <NavLinks
      variant="fill"
      aria-label={t('studioNavText.broadcastPages')}
      items={BROADCAST_SUBNAV_ITEMS.map((item) => ({
        id: item.to,
        to: item.to,
        label: t(item.labelKey),
        active: isBroadcastSubnavActive(current, item.to),
      }))}
    />
  );
}

export function isStudioFansGroup(current: string | undefined): boolean {
  const pathname = current?.split('?')[0] ?? '';
  return (
    pathname === '/studio/fans' ||
    pathname === '/studio/appeals' ||
    pathname === '/studio/comments' ||
    pathname === '/studio/mail' ||
    pathname === '/studio/updates' ||
    pathname === '/studio/audience' ||
    pathname === '/studio/revenue' ||
    pathname === '/studio/stripe'
  );
}

function HubBackLink({
  to,
  label,
  testId,
}: {
  to: string;
  label: string;
  testId: string;
}) {
  const { t } = useTranslation('web');
  return (
    <ButtonLink
      to={to}
      size="sm"
      variant="text"
      className="gap-1.5"
      data-testid={testId}
      aria-label={t('studioNavLabels.backToLabel', { label })}
    >
      <ArrowLeftIcon size={16} aria-hidden />
      {label}
    </ButtonLink>
  );
}

/** Recordings opens from a Broadcast hub card, so it shows a back link to the
 * hub rather than the Broadcast chips, none of which it belongs to. */
export function BroadcastBackLink() {
  const { t } = useTranslation('web');
  return (
    <HubBackLink
      to="/studio/broadcast"
      label={t('studio.goLive')}
      testId="studio-broadcast-back"
    />
  );
}

const onBroadcastHubCardPage = (current: string | undefined) =>
  current?.split('?')[0] === '/studio/recordings';

/** Fans is a hub: its pages open from cards on `/studio/fans` and show a
 * back link to it instead of a second row of tabs. */
export function FansBackLink() {
  const { t } = useTranslation('web');
  return (
    <HubBackLink
      to="/studio/fans"
      label={t('studio.fans')}
      testId="studio-fans-back"
    />
  );
}

const onHubItself = (current: string | undefined, hub: string) =>
  current?.split('?')[0] === hub;

export const hasStudioNestedNav = (current: string | undefined) =>
  (isStudioBroadcastGroup(current) &&
    !onHubItself(current, '/studio/broadcast')) ||
  isStudioCatalogGroup(current) ||
  isStudioChannelGroup(current) ||
  isStudioProfileGroup(current) ||
  (isStudioFansGroup(current) && current?.split('?')[0] !== '/studio/fans');

export const StudioNav = ({ current }: { current?: string }) => (
  <StudioNavigation current={current} />
);

export function StudioMainNavItems() {
  const { t } = useTranslation('web');
  const current = useRouterState({
    select: (state) => state.location.pathname + state.location.searchStr,
  });

  return (
    <div className="flex flex-col gap-2">
      {PRIMARY.filter((item) => item.to !== '/studio').map((item) => (
        <SidebarNavigationItem
          key={item.to}
          to={item.to}
          icon={item.icon}
          label={t(item.labelKey)}
          isSelected={isActive(current, item.to)}
        />
      ))}
    </div>
  );
}

const STUDIO_SECTION_MENU_SLOT = 'min-h-7 min-w-0';
const STUDIO_NESTED_NAV_SLOT = 'flex w-full min-w-0 flex-col';

export function isStudioDetailRoute(current: string | undefined): boolean {
  const pathname = current?.split('?')[0] ?? '';
  return (
    /^\/studio\/releases\/[^/]+$/.test(pathname) ||
    /^\/studio\/sounds\/[^/]+(\/editor)?$/.test(pathname) ||
    /^\/studio\/collections\/[^/]+$/.test(pathname) ||
    /^\/studio\/shows\/(?!episodes\/)[^/]+$/.test(pathname) ||
    /^\/studio\/shows\/episodes\/[^/]+$/.test(pathname)
  );
}

function StudioNavigation({ current }: { current?: string }) {
  const { t } = useTranslation('web');
  const selectedSection = getStudioPrimaryRoute(current) ?? '/studio';
  const sectionLabel =
    PRIMARY.find((item) => item.to === selectedSection)?.labelKey ??
    'nav.studio';

  const submenu = getStudioSubmenuItems(
    selectedSection as keyof typeof SUBMENUS,
  );

  if (submenu.length === 0 || isStudioDetailRoute(current)) {
    return null;
  }

  const showBroadcast =
    isStudioBroadcastGroup(current) &&
    !onHubItself(current, '/studio/broadcast') &&
    !onBroadcastHubCardPage(current);
  const showBroadcastBack = onBroadcastHubCardPage(current);
  const showCatalog = isStudioCatalogGroup(current);
  const showFansBack =
    isStudioFansGroup(current) && current?.split('?')[0] !== '/studio/fans';

  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      data-studio-navigation
      data-testid="studio-navigation"
    >
      <div className={STUDIO_SECTION_MENU_SLOT} data-studio-section-menu>
        <NavLinks
          aria-label={t('studioNavText.sectionPages', {
            section: t(sectionLabel),
          })}
          items={submenu.map((item) => ({
            id: item.to,
            to: item.to,
            label: t(item.labelKey),
            active: isSubmenuActive(current, item.to),
          }))}
        />
      </div>
      {hasStudioNestedNav(current) ? (
        <div
          className={STUDIO_NESTED_NAV_SLOT}
          data-studio-nested-nav
          data-testid="studio-nested-nav"
        >
          {showBroadcast ? <BroadcastSubNav current={current} /> : null}
          {showBroadcastBack ? <BroadcastBackLink /> : null}
          {showCatalog ? <CatalogSubNav current={current} /> : null}
          {isStudioChannelGroup(current) ? (
            <ChannelSubNav current={current} />
          ) : null}
          {isStudioProfileGroup(current) ? (
            <ProfileSubNav current={current} />
          ) : null}
          {showFansBack ? <FansBackLink /> : null}
        </div>
      ) : null}
    </div>
  );
}
