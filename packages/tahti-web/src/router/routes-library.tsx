import {
  createRoute,
  lazyRouteComponent,
  redirect,
} from '@tanstack/react-router';

import { loadLibraryNamespace } from '@tahti-player/i18n';

import { TAHTI_RADIO_SLUG } from '../api/client';
import { diagnosticsEnabled } from '../lib/buildPolicy';
import {
  fanCheckoutReturn,
  parseFanCheckoutReturnSearch,
} from '../lib/fanCheckoutReturn';
import {
  isLibraryFileKind,
  type LibraryFileKind,
} from '../lib/libraryFileKinds';
import { parseStudioSoundsSearch } from '../lib/studioSoundsSearch';
import { appLayoutRoute } from './router-core';
import {
  ArtistView,
  ChannelView,
  ChatView,
  CollectionView,
  GreenRoomView,
  GroupDetailView,
  GroupsDirectoryView,
  JamView,
  ListeningPartyView,
  MessagesView,
  ModerateChannelView,
  MoreView,
  MyVenuesView,
  NewsView,
  NotificationsView,
  SmartLinkView,
  SubscribeView,
  TrackDetailView,
  VenueDetailView,
  VenueRegisterView,
  WhatsNewView,
} from './router-lazy-views';

// Its History tab pulls in react-activity-calendar plus the other
// HistoryCharts components — keep that off the anonymous listen path's
// main bundle rather than loading it on every page.
const LibraryView = lazyRouteComponent(
  () =>
    Promise.all([import('../views/LibraryView'), loadLibraryNamespace()]).then(
      ([module]) => module,
    ),
  'LibraryView',
);

/** The artist overview is Studio Home; Library opens on Favorites. */
export const libraryRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library',
  beforeLoad: () => {
    throw redirect({ to: '/library/favorites', replace: true });
  },
});

/** The catalog lives in Studio → Music; these keep old Library links working. */
export const librarySoundsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/sounds',
  validateSearch: parseStudioSoundsSearch,
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/studio/sounds', search, replace: true });
  },
});

export const libraryReleasesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/releases',
  beforeLoad: () => {
    throw redirect({ to: '/studio/releases' });
  },
});

/** `?tab=` sub-tabs are legacy bookmarks for pages that each have their own
 * route now. */
export const libraryCollectionsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/collections',
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    tab?: 'recordings' | 'media' | 'stash' | 'embeds';
  } => ({
    tab:
      search.tab === 'recordings' ||
      search.tab === 'media' ||
      search.tab === 'stash' ||
      search.tab === 'embeds'
        ? search.tab
        : undefined,
  }),
  beforeLoad: ({ search }) => {
    if (search.tab === 'embeds') {
      throw redirect({ to: '/studio/sounds', search: { tab: 'embeds' } });
    }
    if (search.tab === 'recordings') {
      throw redirect({ to: '/studio/recordings' });
    }
    if (search.tab) {
      throw redirect({
        to: '/library/files',
        search: search.tab === 'stash' ? { kind: 'stash' } : {},
      });
    }
    throw redirect({ to: '/studio/collections', replace: true });
  },
});

export const libraryCollectionEditRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/collections/$slug',
  beforeLoad: ({ params }) => {
    throw redirect({
      to: '/studio/collections/$slug',
      params,
      replace: true,
    });
  },
});

export const libraryRecordingsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/recordings',
  beforeLoad: () => {
    throw redirect({ to: '/studio/recordings', replace: true });
  },
});

export const libraryStashRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/stash',
  beforeLoad: () => {
    throw redirect({
      to: '/library/files',
      search: { kind: 'stash' },
      replace: true,
    });
  },
});

/** Library → Files: media, stash and (desktop) local files behind chips. */
export const libraryFilesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/files',
  validateSearch: (
    search: Record<string, unknown>,
  ): { kind?: LibraryFileKind } =>
    isLibraryFileKind(search.kind) && search.kind !== 'media'
      ? { kind: search.kind }
      : {},
  component: function LibraryFilesRoute() {
    const { kind } = libraryFilesRoute.useSearch();
    return <LibraryView tab="files" kind={kind ?? 'media'} />;
  },
});

export const libraryEmbedsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/embeds',
  beforeLoad: () => {
    throw redirect({
      to: '/studio/sounds',
      search: { tab: 'embeds' },
    });
  },
});

export const libraryFavoritesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/favorites',
  component: () => <LibraryView tab="favorites" />,
});

export const libraryPlaylistsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/playlists',
  component: () => <LibraryView tab="playlists" />,
});

export const libraryHistoryRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/history',
  component: () => <LibraryView tab="history" />,
});

export const libraryFollowingRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/following',
  component: () => <LibraryView tab="following" />,
});

export const librarySmartLinksRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/smartlinks',
  beforeLoad: () => {
    throw redirect({ to: '/studio/smartlinks', replace: true });
  },
});

export const libraryMediaRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/media',
  beforeLoad: () => {
    throw redirect({ to: '/library/files', replace: true });
  },
});

export const libraryLocalRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/local',
  beforeLoad: async () => {
    const { getNativeLibrary } = await import('../lib/nativeLibrary');
    if (!getNativeLibrary()) {
      throw redirect({ to: '/library/favorites' });
    }
    throw redirect({
      to: '/library/files',
      search: { kind: 'local' },
      replace: true,
    });
  },
});

export const libraryMessagesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/library/messages',
  beforeLoad: () => {
    throw redirect({ to: '/messages' });
  },
});

export const messagesAliasRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/messages',
  component: MessagesView,
});

export const messagesThreadRoute = createRoute({
  getParentRoute: () => messagesAliasRoute,
  path: '$id',
  component: () => null,
});

export const favoritesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/favorites',
  beforeLoad: () => {
    throw redirect({ to: '/library/favorites' });
  },
});

export const notificationsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/notifications',
  component: NotificationsView,
});

export const historyRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/history',
  beforeLoad: () => {
    throw redirect({ to: '/library/history' });
  },
});

function importAddOnsRedirect(
  search: Record<string, unknown>,
  provider?: string,
): never {
  const status = typeof search.status === 'string' ? search.status : null;
  throw redirect({
    to: '/settings/$section',
    params: { section: 'plugin-store' },
    search: {
      category: 'import',
      ...(status ? { status } : {}),
      ...(status && provider ? { provider } : {}),
    },
  });
}

export const sourcesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/sources',
  beforeLoad: ({ search }) =>
    importAddOnsRedirect(search as Record<string, unknown>),
});

export const sourcesTabRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/sources/$id',
  beforeLoad: ({ search, params }) =>
    importAddOnsRedirect(search as Record<string, unknown>, params.id),
});

export const venuesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/venues',
  beforeLoad: () => {
    throw redirect({ to: '/discover', search: { tab: 'venues' } });
  },
});

export const venuesRegisterRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/venues/register',
  component: VenueRegisterView,
});

export const myVenuesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/venues/mine',
  component: MyVenuesView,
});

export const venueDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/v/$slug',
  component: function VenueDetailRoute() {
    const { slug } = venueDetailRoute.useParams();
    return <VenueDetailView slug={slug} />;
  },
});

export const moreRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/more',
  beforeLoad: () => {
    if (!diagnosticsEnabled) {
      throw redirect({ to: '/' });
    }
  },
  component: MoreView,
});

export const whatsNewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/whats-new',
  component: WhatsNewView,
});

export const newsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/news',
  component: NewsView,
});

export const channelRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/channel/$slug',
  validateSearch: (
    search: Record<string, unknown>,
  ): { edit?: boolean; view?: 'channel'; calendar?: boolean } => {
    const raw = search.edit;
    const view = search.view === 'channel' ? { view: 'channel' as const } : {};
    const calendar =
      search.calendar === true || search.calendar === 'true'
        ? { calendar: true }
        : {};
    if (raw === true || raw === 1 || raw === '1' || raw === 'true') {
      return { edit: true, ...view, ...calendar };
    }
    return { ...view, ...calendar };
  },
  beforeLoad: ({ params, search }) => {
    if (
      params.slug === TAHTI_RADIO_SLUG &&
      !search.edit &&
      search.view !== 'channel'
    ) {
      throw redirect({
        to: '/radio/station/$stationId',
        params: { stationId: TAHTI_RADIO_SLUG },
        replace: true,
      });
    }
  },
  component: function ChannelRoute() {
    const { slug } = channelRoute.useParams();
    return <ChannelView slug={slug} />;
  },
});

export const artistRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/u/$username',
  beforeLoad: ({ params }) => {
    if (params.username === TAHTI_RADIO_SLUG) {
      throw redirect({
        to: '/radio/station/$stationId',
        params: { stationId: TAHTI_RADIO_SLUG },
        replace: true,
      });
    }
  },
  component: function ArtistRoute() {
    const { username } = artistRoute.useParams();
    return <ArtistView username={username} />;
  },
});

export const groupsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/groups',
  component: GroupsDirectoryView,
});

export const groupDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/groups/$slug',
  component: function GroupDetailRoute() {
    const { slug } = groupDetailRoute.useParams();
    return <GroupDetailView slug={slug} />;
  },
});

export const jamRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/jam/$code',
  component: function JamRoute() {
    const { code } = jamRoute.useParams();
    return <JamView code={code} />;
  },
});

export const listeningPartyRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/party/$id',
  component: function ListeningPartyRoute() {
    const { id } = listeningPartyRoute.useParams();
    return <ListeningPartyView id={id} />;
  },
});

export const moderateChannelRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/moderate/$slug',
  component: function ModerateChannelRoute() {
    const { slug } = moderateChannelRoute.useParams();
    return <ModerateChannelView slug={slug} />;
  },
});

export const collectionRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/u/$username/c/$slug',
  component: function CollectionRoute() {
    const { slug } = collectionRoute.useParams();
    return <CollectionView slug={slug} />;
  },
});

export const trackDetailRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/t/$id',
  validateSearch: (search: Record<string, unknown>): { key?: string } => ({
    key: typeof search.key === 'string' ? search.key : undefined,
  }),
  component: function TrackDetailRoute() {
    const { id } = trackDetailRoute.useParams();
    const { key } = trackDetailRoute.useSearch();
    return <TrackDetailView id={id} shareKey={key} />;
  },
});

export const smartLinkRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/r/$slug',
  component: function SmartLinkRoute() {
    const { slug } = smartLinkRoute.useParams();
    return <SmartLinkView slug={slug} />;
  },
});

export const chatIndexRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/chat',
  beforeLoad: () => {
    throw redirect({
      to: '/chat/$slug',
      params: { slug: 'tahti-selects' },
    });
  },
  component: () => null,
});

export const chatSlugRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/chat/$slug',
  component: function ChatSlugRoute() {
    const { slug } = chatSlugRoute.useParams();
    return <ChatView slug={slug} />;
  },
});

export const subscribeRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/subscribe/$username',
  validateSearch: parseFanCheckoutReturnSearch,
  component: function SubscribeRoute() {
    const { username } = subscribeRoute.useParams();
    const search = subscribeRoute.useSearch();
    return (
      <SubscribeView
        username={username}
        checkoutReturn={fanCheckoutReturn(search)}
      />
    );
  },
});

export const greenRoomRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/u/$username/green-room',
  component: function GreenRoomRoute() {
    const { username } = greenRoomRoute.useParams();
    return <GreenRoomView username={username} />;
  },
});
