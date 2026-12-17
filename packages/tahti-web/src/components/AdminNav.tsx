import { useNavigate } from '@tanstack/react-router';
import {
  ArrowLeftIcon,
  BanknoteIcon,
  BlocksIcon,
  Building2Icon,
  Disc3Icon,
  FileTextIcon,
  GaugeIcon,
  HandshakeIcon,
  HardDriveIcon,
  ImageIcon,
  LandmarkIcon,
  LanguagesIcon,
  LayoutGridIcon,
  LibraryIcon,
  ListVideoIcon,
  MapIcon,
  MapPinIcon,
  MegaphoneIcon,
  MessageSquareIcon,
  NewspaperIcon,
  PuzzleIcon,
  RadioIcon,
  RadioTowerIcon,
  ServerIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  TrophyIcon,
  UsersIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import { Badge, ButtonLink, TabLabel, Tabs } from '@tahti-player/ui';

import { matchesSectionRoute } from '../lib/sectionNavigation';
import {
  SectionTabs,
  TAB_STRIP_FADE,
  useSelectedTabInView,
  type SectionTabsItem,
} from './SectionTabs';

/** A page's own sibling pages (for example Radio's Feature, Playlist and
 * Shows), shown in the sub-tab row instead of a section's page list. */
export type AdminSubPages = {
  label: string;
  items: SectionTabsItem[];
};

/**
 * Admin chrome (`PRIMARY` below) is not exhaustive. These paths are still
 * routable but only via redirects, deep links, or a parent tab’s search —
 * see `NAVIGATION-SITEMAP.md` / navigation-flow-audit. Keep this list in
 * sync when adding a redirect-only admin URL.
 */
export const ADMIN_TAB_ONLY_ROUTES = [
  '/admin/activity', // → /admin/logs
  '/admin/disco-widgets', // → /admin/addons
  '/admin/grants/$year', // governance grants child
  '/admin/moderation/$tab', // moderation search tabs
  '/admin/orphan-pages/$tab', // orphan-pages search tabs
  '/admin/support', // → /admin/moderation?tab=support
  '/admin/reports', // moderation / content-reports
  '/admin/feature-requests', // moderation feature-requests tab
  '/admin/content-reports', // moderation content-reports tab
  '/admin/radio-submissions',
  '/admin/radio-station-suggestions',
  '/admin/agm',
  '/admin/beta',
  '/admin/files',
  '/admin/governance/$tab',
  '/admin/grants',
  '/admin/hubs/$hub',
  '/admin/missed-shows',
  '/admin/storage/$userId',
  '/admin/status', // → /admin#status-checks
  '/admin/monitoring', // → /admin?tab=monitoring
] as const;

const ADMIN_PAGE_KEYS = {
  '/admin': 'admin:adminPages.dashboard',
  '/admin/logs': 'admin:adminPages.logs',
  '/admin/monitoring': 'admin:adminPages.monitoring',
  '/admin/moderation': 'admin:adminPages.moderation',
  '/admin/users': 'admin:adminPages.users',
  '/admin/community': 'admin:adminPages.community',
  '/admin/content': 'admin:adminPages.content',
  '/admin/radio': 'admin:adminPages.radio',
  '/admin/news': 'admin:adminPages.news',
  '/admin/streams': 'admin:adminPages.streams',
  '/admin/venues': 'admin:adminPages.venues',
  '/admin/top-lists': 'admin:adminPages.topLists',
  '/admin/announcements': 'admin:adminPages.announcements',
  '/admin/storage': 'admin:adminPages.storage',
  '/admin/artwork-presets': 'admin:adminPages.artworkPresets',
  '/admin/financial': 'admin:adminPages.financial',
  '/admin/governance': 'admin:adminPages.governance',
  '/admin/addons': 'admin:adminPages.addons',
  '/admin/plugins': 'admin:adminPages.plugins',
  '/admin/status': 'admin:adminPages.status',
  '/admin/vendors': 'admin:adminPages.vendors',
  '/admin/encoding-queue': 'admin:adminPages.encodingQueue',
  '/admin/i18n': 'admin:adminPages.i18n',
  '/admin/tahti-selects': 'admin:adminPages.tahtiSelects',
  '/admin/orphan-pages': 'admin:adminPages.orphanPages',
  '/admin/map': 'admin:adminPages.map',
  '/admin/diagnostics': 'admin:adminPages.diagnostics',
  '/admin/hubs/content': 'admin:adminNav.sectionContent',
  '/admin/hubs/coop': 'admin:adminNav.sectionCoop',
  '/admin/hubs/platform': 'admin:adminNav.sectionPlatform',
} as const satisfies Record<string, ParseKeys<['web', 'admin']>>;

const ADMIN_SECTION_KEYS = {
  overview: 'admin:adminNav.sectionOverview',
  inbox: 'admin:adminNav.sectionInbox',
  people: 'admin:adminNav.sectionPeople',
  content: 'admin:adminNav.sectionContent',
  coop: 'admin:adminNav.sectionCoop',
  platform: 'admin:adminNav.sectionPlatform',
} as const satisfies Record<string, ParseKeys<['web', 'admin']>>;

export const ADMIN_HUB_DESCRIPTION_KEYS = {
  '/admin/hubs/content': 'admin:adminNav.hubContentDescription',
  '/admin/hubs/coop': 'admin:adminNav.hubCoopDescription',
  '/admin/hubs/platform': 'admin:adminNav.hubPlatformDescription',
} as const satisfies Record<string, ParseKeys<['web', 'admin']>>;

export const ADMIN_PAGE_DESCRIPTION_KEYS = {
  '/admin': 'admin:adminPages.dashboardDescription',
  '/admin/logs': 'admin:adminPages.logsDescription',
  '/admin/moderation': 'admin:adminPages.moderationDescription',
  '/admin/users': 'admin:adminPages.usersDescription',
  '/admin/community': 'admin:adminPages.communityDescription',
  '/admin/content': 'admin:adminPages.contentDescription',
  '/admin/radio': 'admin:adminPages.radioDescription',
  '/admin/news': 'admin:adminPages.newsDescription',
  '/admin/streams': 'admin:adminPages.streamsDescription',
  '/admin/venues': 'admin:adminPages.venuesDescription',
  '/admin/top-lists': 'admin:adminPages.topListsDescription',
  '/admin/announcements': 'admin:adminPages.announcementsDescription',
  '/admin/storage': 'admin:adminPages.storageDescription',
  '/admin/artwork-presets': 'admin:adminPages.artworkPresetsDescription',
  '/admin/financial': 'admin:adminPages.financialDescription',
  '/admin/governance': 'admin:adminPages.governanceDescription',
  '/admin/addons': 'admin:adminPages.addonsDescription',
  '/admin/plugins': 'admin:adminPages.pluginsDescription',
  '/admin/vendors': 'admin:adminPages.vendorsDescription',
  '/admin/encoding-queue': 'admin:adminPages.encodingQueueDescription',
  '/admin/i18n': 'admin:adminPages.i18nDescription',
  '/admin/tahti-selects': 'admin:adminPages.tahtiSelectsDescription',
  '/admin/orphan-pages': 'admin:adminPages.orphanPagesDescription',
  '/admin/map': 'admin:adminPages.mapDescription',
  '/admin/diagnostics': 'admin:adminPages.diagnosticsDescription',
  '/admin/hubs/content': 'admin:adminPages.hubContentCardDescription',
  '/admin/hubs/coop': 'admin:adminPages.hubCoopCardDescription',
  '/admin/hubs/platform': 'admin:adminPages.hubPlatformCardDescription',
} as const satisfies Record<string, ParseKeys<['web', 'admin']>>;

export function adminPageLabelKey(
  to: string,
): ParseKeys<['web', 'admin']> | null {
  return ADMIN_PAGE_KEYS[to as keyof typeof ADMIN_PAGE_KEYS] ?? null;
}

export function adminPageDescriptionKey(
  to: string,
): ParseKeys<['web', 'admin']> | null {
  return (
    ADMIN_PAGE_DESCRIPTION_KEYS[
      to as keyof typeof ADMIN_PAGE_DESCRIPTION_KEYS
    ] ?? null
  );
}

export function adminSectionLabelKey(
  id: string,
): ParseKeys<['web', 'admin']> | null {
  return ADMIN_SECTION_KEYS[id as keyof typeof ADMIN_SECTION_KEYS] ?? null;
}

export const PRIMARY = [
  {
    to: '/admin',
    label: 'Dashboard',
    Icon: GaugeIcon,
    icon: <GaugeIcon size={16} aria-hidden />,
    description: 'Platform health and the work that needs a board eye.',
  },
  {
    to: '/admin/logs',
    label: 'Logs',
    Icon: FileTextIcon,
    icon: <FileTextIcon size={16} aria-hidden />,
    description:
      'Live container logs from every service in the production stack.',
  },
  {
    to: '/admin/moderation',
    label: 'Inbox',
    Icon: ShieldCheckIcon,
    icon: <ShieldCheckIcon size={16} aria-hidden />,
    description:
      'Support, beta applications, radio submissions, Selects, content reports, and feature requests — one tabbed queue.',
  },
  {
    to: '/admin/users',
    label: 'Users',
    Icon: UsersIcon,
    icon: <UsersIcon size={16} aria-hidden />,
    description: 'Search accounts and edit role, membership, and suspension.',
  },
  {
    to: '/admin/community',
    label: 'Community',
    Icon: MessageSquareIcon,
    icon: <MessageSquareIcon size={16} aria-hidden />,
    description: 'Chat volume and mail delivery for the last day.',
  },
  {
    to: '/admin/content',
    label: 'Catalog',
    Icon: LibraryIcon,
    icon: <LibraryIcon size={16} aria-hidden />,
    description:
      'System content overview — catalog totals, latest uploads, and recordings.',
  },
  {
    to: '/admin/radio',
    label: 'Radio',
    Icon: RadioIcon,
    icon: <RadioIcon size={16} aria-hidden />,
    description:
      'Tahti Radio and Tahti Selects rotation, live from the station.',
  },
  {
    to: '/admin/news',
    label: 'News',
    Icon: NewspaperIcon,
    icon: <NewspaperIcon size={16} aria-hidden />,
    description: 'Publish platform-wide news posts.',
  },
  {
    to: '/admin/streams',
    label: 'Streams',
    Icon: RadioTowerIcon,
    icon: <RadioTowerIcon size={16} aria-hidden />,
    description: 'Monitor live ingest and stream health across channels.',
  },
  {
    to: '/admin/venues',
    label: 'Venues',
    Icon: MapPinIcon,
    icon: <MapPinIcon size={16} aria-hidden />,
    description: 'Verify and manage registered venue listings.',
  },
  {
    to: '/admin/top-lists',
    label: 'Top lists',
    Icon: TrophyIcon,
    icon: <TrophyIcon size={16} aria-hidden />,
    description: 'Editorial top-track and top-artist lists.',
  },
  {
    to: '/admin/announcements',
    label: 'Announcements',
    Icon: MegaphoneIcon,
    icon: <MegaphoneIcon size={16} aria-hidden />,
    description: 'Site-wide banners and announcement messages.',
  },
  {
    to: '/admin/storage',
    label: 'Storage',
    Icon: HardDriveIcon,
    icon: <HardDriveIcon size={16} aria-hidden />,
    description:
      'Disk/object storage space, quotas, and every uploaded file across the platform.',
  },
  {
    to: '/admin/artwork-presets',
    label: 'Artwork presets',
    Icon: ImageIcon,
    icon: <ImageIcon size={16} aria-hidden />,
    description:
      'Choose and replace the abstract artwork defaults for uploads.',
  },
  {
    to: '/admin/financial',
    label: 'Financial',
    Icon: BanknoteIcon,
    icon: <BanknoteIcon size={16} aria-hidden />,
    description: 'Membership revenue, payouts, and financial records.',
  },
  {
    to: '/admin/governance',
    label: 'Governance',
    Icon: LandmarkIcon,
    icon: <LandmarkIcon size={16} aria-hidden />,
    description:
      'Member votes, annual reports, grants, and AGM — hub of area cards.',
  },
  {
    to: '/admin/addons',
    label: 'Add-ons',
    Icon: BlocksIcon,
    icon: <BlocksIcon size={16} aria-hidden />,
    description:
      'Register and manage available listener, artist, and admin add-ons.',
  },
  {
    to: '/admin/plugins',
    label: 'Plugins',
    Icon: BlocksIcon,
    icon: <BlocksIcon size={16} aria-hidden />,
    description:
      'Read-only marketplace catalog and which discovery add-ons this install has.',
  },
  {
    to: '/admin/diagnostics',
    label: 'Diagnostics',
    Icon: StethoscopeIcon,
    icon: <StethoscopeIcon size={16} aria-hidden />,
    description:
      'Logs, orphan pages, the screen atlas, and a test notification sender.',
  },
  {
    to: '/admin/encoding-queue',
    label: 'Encoding queue',
    Icon: ListVideoIcon,
    icon: <ListVideoIcon size={16} aria-hidden />,
    description:
      'Upload transcode jobs by state, live: retry, remove, pause the queue, re-queue stuck uploads.',
  },
  {
    to: '/admin/vendors',
    label: 'Vendors',
    Icon: Building2Icon,
    icon: <Building2Icon size={16} aria-hidden />,
    description: 'Track vendors, integrations, launch checks, and DPAs.',
  },
  {
    to: '/admin/i18n',
    label: 'Languages',
    Icon: LanguagesIcon,
    icon: <LanguagesIcon size={16} aria-hidden />,
    description: 'Add languages and import translation CSVs.',
  },
  {
    to: '/admin/tahti-selects',
    label: 'Tahti Selects',
    Icon: Disc3Icon,
    icon: <Disc3Icon size={16} aria-hidden />,
    description: 'Manage the Tahti Selects editorial stream and rotation.',
  },
  {
    to: '/admin/orphan-pages',
    label: 'Orphan pages',
    Icon: PuzzleIcon,
    icon: <PuzzleIcon size={16} aria-hidden />,
    description:
      'Real pages that shipped without a menu entry or an in-app link, gathered here as tabs.',
  },
  {
    to: '/admin/map',
    label: 'Map',
    Icon: MapIcon,
    icon: <MapIcon size={16} aria-hidden />,
    description: 'Screen atlas of listener, studio, and admin surfaces.',
  },
  {
    to: '/admin/hubs/content',
    label: 'Content',
    Icon: LayoutGridIcon,
    icon: <LayoutGridIcon size={16} aria-hidden />,
    description:
      'News, announcements, Selects, top lists, radio, venues, artwork presets and the catalog.',
  },
  {
    to: '/admin/hubs/coop',
    label: 'Co-op',
    Icon: HandshakeIcon,
    icon: <HandshakeIcon size={16} aria-hidden />,
    description: 'Board, AGM, grants, annual reports, records and finances.',
  },
  {
    to: '/admin/hubs/platform',
    label: 'Platform',
    Icon: ServerIcon,
    icon: <ServerIcon size={16} aria-hidden />,
    description:
      'Add-ons, languages, vendors, storage, streams, logs and diagnostics.',
  },
] as const;

const pages = (paths: readonly string[]) =>
  paths.map((to) => PRIMARY.find((item) => item.to === to)!);

type AdminSection = {
  id: string;
  label: string;
  /** A hub section's first page is a page of cards; its other pages show a
   * back link to it instead of a row of tabs. */
  hub?: string;
  items: ReturnType<typeof pages>;
};

export const ADMIN_SECTIONS: readonly AdminSection[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: pages(['/admin']),
  },
  {
    id: 'inbox',
    label: 'Inbox',
    items: pages(['/admin/moderation']),
  },
  {
    id: 'people',
    label: 'People',
    items: pages(['/admin/users', '/admin/community']),
  },
  {
    id: 'content',
    label: 'Content',
    hub: '/admin/hubs/content',
    items: pages([
      '/admin/hubs/content',
      '/admin/news',
      '/admin/announcements',
      '/admin/tahti-selects',
      '/admin/top-lists',
      '/admin/radio',
      '/admin/venues',
      '/admin/artwork-presets',
      '/admin/content',
    ]),
  },
  {
    id: 'coop',
    label: 'Co-op',
    hub: '/admin/hubs/coop',
    items: pages(['/admin/hubs/coop', '/admin/governance', '/admin/financial']),
  },
  {
    id: 'platform',
    label: 'Platform',
    hub: '/admin/hubs/platform',
    items: pages([
      '/admin/hubs/platform',
      '/admin/addons',
      '/admin/plugins',
      '/admin/i18n',
      '/admin/vendors',
      '/admin/storage',
      '/admin/streams',
      '/admin/encoding-queue',
      '/admin/diagnostics',
      '/admin/logs',
      '/admin/orphan-pages',
      '/admin/map',
    ]),
  },
];

/** Opened from Diagnostics hub cards; stay in the Platform section but
 * do not appear as Platform hub cards themselves. */
const PLATFORM_DIAGNOSTICS_PAGES = new Set([
  '/admin/logs',
  '/admin/orphan-pages',
  '/admin/map',
]);

export function adminSectionForPath(
  current: string | undefined,
): AdminSection | undefined {
  return ADMIN_SECTIONS.find((section) =>
    section.items.some((item) => isAdminNavItemActive(current, item.to)),
  );
}

export function adminHubItems(hub: string) {
  const section = ADMIN_SECTIONS.find((item) => item.hub === hub);
  if (!section) {
    return [];
  }
  return section.items.filter((item) => {
    if (item.to === hub) {
      return false;
    }
    if (
      hub === '/admin/hubs/platform' &&
      PLATFORM_DIAGNOSTICS_PAGES.has(item.to)
    ) {
      return false;
    }
    return true;
  });
}

/** Pages opened from a card on another admin page rather than from a section
 * hub link back to that page instead of the hub. */
export const ADMIN_PARENT_PAGES = {
  diagnostics: {
    to: '/admin/diagnostics',
    search: undefined,
    labelKey: 'admin:adminPages.diagnostics',
  },
  storageFiles: {
    to: '/admin/storage',
    search: { tab: 'files' },
    labelKey: 'admin:adminPages.storage',
  },
  governance: {
    to: '/admin/governance',
    search: undefined,
    labelKey: 'admin:adminPages.governance',
  },
  governanceGrants: {
    to: '/admin/governance/grants',
    search: undefined,
    labelKey: 'admin:grantCycle.grants',
  },
} as const satisfies Record<
  string,
  {
    to: string;
    search: Record<string, string> | undefined;
    labelKey: ParseKeys<['web', 'admin']>;
  }
>;

export type AdminParentPageId = keyof typeof ADMIN_PARENT_PAGES;

const SUBMENU_SLOT_CLASS = 'min-h-7';

export function isAdminNavItemActive(
  location: string | undefined,
  to: string,
): boolean {
  const current = location?.split('?')[0];
  if (to === '/admin') {
    return current === to;
  }
  const prefixes =
    to === '/admin/governance'
      ? (['/admin/governance', '/admin/grants'] as const)
      : [to];
  return matchesSectionRoute(current, prefixes);
}

function useAdminNavParts(
  current: string | undefined,
  moderationPendingCount: number | undefined,
  parent?: AdminParentPageId,
  subPages?: AdminSubPages,
) {
  const { t } = useTranslation(['web', 'admin']);
  const navigate = useNavigate();
  const section = adminSectionForPath(current);
  const pageLabel = (item: { to: string; label: string }) => {
    const key = adminPageLabelKey(item.to);
    return key ? t(key) : item.label;
  };
  const sectionLabel = (item: { id: string; label: string }) => {
    const key = adminSectionLabelKey(item.id);
    return key ? t(key) : item.label;
  };

  const selectedSectionIndex = ADMIN_SECTIONS.findIndex(
    (item) => item.id === section?.id,
  );
  const sectionTabsRef = useSelectedTabInView(selectedSectionIndex);
  const tabs = (
    <div
      ref={sectionTabsRef}
      className="w-fit max-w-full min-w-0"
      data-admin-section-tabs
    >
      <Tabs.Root
        variant="segmented"
        className="w-fit max-w-full gap-0"
        selectedIndex={Math.max(0, selectedSectionIndex)}
        onChange={(index) => {
          const target = ADMIN_SECTIONS[index];
          const firstPage = target?.hub ?? target?.items[0]?.to;
          if (firstPage) {
            void navigate({ to: firstPage });
          }
        }}
        tabClassName={
          selectedSectionIndex < 0
            ? 'data-[selected]:bg-transparent data-[selected]:text-foreground-secondary data-[selected]:shadow-none data-[selected]:ring-0'
            : undefined
        }
      >
        <Tabs.List
          aria-label={t('admin:adminNav.sections')}
          className={`tahti-hide-scrollbar flex-nowrap overflow-x-auto [&>*]:shrink-0 ${TAB_STRIP_FADE}`}
        >
          {ADMIN_SECTIONS.map((item) => (
            <Tabs.Tab key={item.id}>
              <TabLabel icon={item.items[0]?.icon}>
                <span className="inline-flex items-center gap-1.5">
                  {sectionLabel(item)}
                  {item.id === 'inbox' && moderationPendingCount ? (
                    <Badge
                      variant="pill"
                      color="red"
                      data-testid="admin-inbox-count"
                    >
                      {moderationPendingCount}
                    </Badge>
                  ) : null}
                </span>
              </TabLabel>
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.Root>
    </div>
  );
  const onHubChild =
    section?.hub !== undefined && !isAdminNavItemActive(current, section.hub);
  const parentPage = parent ? ADMIN_PARENT_PAGES[parent] : null;
  const back = parentPage
    ? { ...parentPage, label: t(parentPage.labelKey) }
    : section?.hub && onHubChild && !subPages
      ? { to: section.hub, search: undefined, label: sectionLabel(section) }
      : null;
  const menu = (
    <div className={SUBMENU_SLOT_CLASS} data-admin-section-menu>
      {subPages ? (
        <SectionTabs aria-label={subPages.label} items={subPages.items} />
      ) : back ? (
        <ButtonLink
          to={back.to}
          search={back.search}
          size="sm"
          variant="text"
          className="gap-1.5"
          data-testid="admin-hub-back"
          aria-label={t('admin:adminNav.backTo', { section: back.label })}
        >
          <ArrowLeftIcon size={16} aria-hidden />
          {back.label}
        </ButtonLink>
      ) : section && !section.hub && section.items.length > 1 ? (
        <SectionTabs
          aria-label={t('admin:adminNav.sectionPages', {
            section: sectionLabel(section),
          })}
          items={section.items.map((link) => ({
            id: link.to,
            label: pageLabel(link),
            icon: link.icon,
            to: link.to,
            active: isAdminNavItemActive(current, link.to),
          }))}
        />
      ) : null}
    </div>
  );

  return { tabs, menu };
}

/** Grows page-by-page alongside the admin port — see UI-REDESIGN-WORKLOG.md. */
export function AdminNav({
  current,
  splitLayout = true,
  moderationPendingCount,
}: {
  current?: string;
  splitLayout?: boolean;
  moderationPendingCount?: number;
}) {
  const { tabs, menu } = useAdminNavParts(current, moderationPendingCount);

  return splitLayout ? (
    <>
      {tabs}
      {menu}
    </>
  ) : (
    <div className="flex flex-col gap-3" data-testid="admin-page-layout">
      {tabs}
      {menu}
    </div>
  );
}

/** Standard admin page shell: primary section tabs across the top, the
 * current section's page list directly below as a row of smaller icon
 * tabs (not a left-docked sidebar column), then page content below both. */
export function AdminPageLayout({
  current,
  moderationPendingCount,
  parent,
  subPages,
  children,
}: {
  current?: string;
  moderationPendingCount?: number;
  parent?: AdminParentPageId;
  subPages?: AdminSubPages;
  children: ReactNode;
}) {
  const { tabs, menu } = useAdminNavParts(
    current,
    moderationPendingCount,
    parent,
    subPages,
  );

  return (
    <div className="flex flex-col gap-3" data-admin-shell>
      {tabs}
      {menu}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
