import {
  Link,
  useNavigate,
  useRouter,
  useSearch,
} from '@tanstack/react-router';
import {
  Disc3Icon,
  DiscAlbumIcon,
  HeadphonesIcon,
  LibraryIcon,
  ListMusicIcon,
  ListOrderedIcon,
  Mic2Icon,
  PlayIcon,
  PlusIcon,
  RadioTowerIcon,
  UploadIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  Dialog,
  EditIconLink,
  FilterBar,
  FilterChips,
  Input,
  MediaArtwork,
  OverflowMenu,
  Select,
  TabLabel,
  Tabs,
  Toggle,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  createStudioCollection,
  deleteStudioCollection,
  fetchStudioCollection,
  fetchStudioCollections,
} from '../../api/studio';
import type {
  StudioCollection,
  StudioCollectionItem,
} from '../../api/studio-types';
import type { TahtiPlayable } from '../../api/types';
import { SubscribedCollections } from '../../components/library/SubscribedCollections';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioCollectionMoreMenu } from '../../components/StudioCollectionMoreMenu';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { WebM3uImportDialog } from '../../components/WebM3uImportDialog';
import {
  collectionStyleLabel,
  normalizeCollectionStyle,
} from '../../content/collectionStyles';
import { hasStudioAccess } from '../../lib/accountRoles';
import { collectionKind, type CollectionKind } from '../../lib/collectionKind';
import { toEmbedPlaybackProvider } from '../../lib/embedSrc';
import { placeholderArtworkUrl } from '../../lib/placeholderArt';
import { toastWithUndo } from '../../lib/undoToast';
import { webT } from '../../lib/webT';
import { useAuthStore } from '../../stores/authStore';
import { usePlayerStore } from '../../stores/playerStore';
import { CollectionOrderButton } from './CollectionOrderButton';
import { COLLECTION_TAB_KEYS, collectionRowMeta } from './collectionRowMeta';

/** Styles this quick-create dialog and the filter tabs offer — a subset of
 * CollectionStyleId (no SINGLE; those come from linking a release, not from
 * a blank "new collection" flow). Icons are kept local since the shared
 * content/ modules stay JSX-free. */
const CREATE_STYLE_ICONS = {
  ALBUM: <Disc3Icon size={18} aria-hidden />,
  EP: <DiscAlbumIcon size={18} aria-hidden />,
  PLAYLIST: <ListMusicIcon size={18} aria-hidden />,
  DJ_SET_SERIES: <HeadphonesIcon size={18} aria-hidden />,
  PODCAST: <Mic2Icon size={18} aria-hidden />,
  SERIES: <RadioTowerIcon size={18} aria-hidden />,
} as const;

type CreateStyle = keyof typeof CREATE_STYLE_ICONS;
type CollectionFilter = 'ALL' | CreateStyle;

const CREATE_STYLES = (Object.keys(CREATE_STYLE_ICONS) as CreateStyle[]).map(
  (id) => ({
    id,
    label: collectionStyleLabel(id),
    icon: CREATE_STYLE_ICONS[id],
  }),
);

const collectionStyle = (collection: StudioCollection): CreateStyle => {
  const normalized = normalizeCollectionStyle(
    collection.style ?? collection.type,
  );
  // This view's tabs and quick-create dialog don't have a dedicated
  // Single bucket — group singles under Album, same as before.
  return normalized === 'SINGLE' ? 'ALBUM' : normalized;
};

const KIND_FILTER: Record<CollectionKind, CreateStyle> = {
  album: 'ALBUM',
  'dj-set': 'DJ_SET_SERIES',
  other: 'PLAYLIST',
};

/** The filter tab a collection counts under. A generic playlist goes
 * through the artist page's guess, so a "Sets" playlist sits under DJ sets
 * in both places. */
const collectionFilterStyle = (collection: StudioCollection): CreateStyle => {
  const style = collectionStyle(collection);
  if (style !== 'PLAYLIST') {
    return style;
  }
  return KIND_FILTER[
    collectionKind({ type: collection.type, style, name: collection.name })
  ];
};

/** Playlists and DJ sets get the dedicated playlist editor
 * (`StudioPlaylistEditorView`); every other style keeps the Design editor. */
const editorRouteFor = (collection: StudioCollection) =>
  ['PLAYLIST', 'DJ_SET_SERIES'].includes(collectionStyle(collection))
    ? '/studio/playlists/$slug'
    : '/studio/collections/$slug';

function menuKindLabel(c: StudioCollection) {
  const label = collectionStyleLabel(collectionStyle(c));
  return label === 'EP' ? label : label.toLowerCase();
}

function collectionItemPlayable(
  item: StudioCollectionItem,
  fallbackArtist: string,
): TahtiPlayable | null {
  const sound = item.sound;
  if (!sound) {
    return null;
  }
  const artist = sound.artist?.displayName ?? fallbackArtist;
  const coverUrl = sound.bannerUrl ?? placeholderArtworkUrl(sound.id);
  const audio = sound.audioUrl ?? item.audioUrl;
  if (audio) {
    return {
      id: `sound:${sound.id}`,
      kind: 'sound',
      title: sound.title,
      artist,
      coverUrl,
      peaks: sound.peaks ?? null,
      streamUrl: audio,
      protocol: audio.includes('.m3u8') ? 'hls' : 'https',
    };
  }
  if (sound.embedProvider && sound.embedUri) {
    const provider = toEmbedPlaybackProvider(sound.embedProvider);
    return {
      id: `sound:${sound.id}`,
      kind: 'sound',
      title: sound.title,
      artist,
      coverUrl,
      peaks: sound.peaks ?? null,
      streamUrl: '',
      protocol: 'https',
      sourceProvider: provider,
      embed: { provider, embedUri: sound.embedUri },
    };
  }
  return null;
}

export function StudioCollectionsView() {
  const { t } = useTranslation(['web', 'studio']);
  const user = useAuthStore((s) => s.user);
  const play = usePlayerStore((s) => s.play);
  const [playingSlug, setPlayingSlug] = useState<string | null>(null);
  const canCreate = hasStudioAccess(user);
  const navigate = useNavigate();
  const router = useRouter();
  const [rows, setRows] = useState<StudioCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [name, setName] = useState('');
  const [style, setStyle] = useState<CreateStyle>('ALBUM');
  const search = useSearch({ strict: false }) as {
    q?: string;
    type?: string;
  };
  const [filter, setFilter] = useState<CollectionFilter>(() => {
    const type = search.type?.toUpperCase();
    if (type && CREATE_STYLES.some((option) => option.id === type)) {
      return type as CreateStyle;
    }
    return 'ALL';
  });
  const [query, setQuery] = useState(() => search.q ?? '');
  const [visibility, setVisibility] = useState<
    'PUBLIC' | 'UNLISTED' | 'PRIVATE'
  >('PRIVATE');
  const [releaseDate, setReleaseDate] = useState('');
  const [genres, setGenres] = useState('');
  const [collaborative, setCollaborative] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const nextQ = query.trim() || undefined;
    const nextType = filter === 'ALL' ? undefined : filter;
    if (
      (search.q ?? undefined) === nextQ &&
      (search.type ?? undefined) === nextType
    ) {
      return;
    }
    void navigate({
      to: '/studio/collections',
      search: (prev) => ({
        ...prev,
        q: nextQ,
        type: nextType,
      }),
      replace: true,
    });
  }, [filter, navigate, query, search.q, search.type]);

  const reload = () => {
    void fetchStudioCollections().then((res) => {
      setRows(res.data);
      setLoadError(
        res.meta.source === 'api' ? (res.meta.reason ?? null) : null,
      );
      setLoading(false);
    });
  };

  useEffect(() => {
    reload();
  }, []);

  const closeCreate = () => {
    setCreateOpen(false);
    setName('');
    setStyle('ALBUM');
    setVisibility('PRIVATE');
    setReleaseDate('');
    setGenres('');
    setCollaborative(false);
    setBusy(false);
  };

  const submitCreate = () => {
    if (!name.trim() || busy) {
      return;
    }
    setBusy(true);
    void createStudioCollection({
      name: name.trim(),
      style,
      isPublic: visibility === 'PUBLIC',
      visibility,
      releaseDate: releaseDate || null,
      genres: genres
        .split(',')
        .map((genre) => genre.trim())
        .filter(Boolean)
        .slice(0, 5),
      collaborative:
        style === 'PLAYLIST' && visibility === 'PUBLIC' && collaborative,
    })
      .then((r) => {
        setBusy(false);
        if (!r.ok) {
          toast.error(r.error);
          return;
        }
        const created = r.data;
        const editorPath = editorRouteFor(created).replace(
          '$slug',
          created.slug,
        );
        closeCreate();
        reload();
        toastWithUndo(
          webT()('strings50n.createdNamed', { name: created.name }),
          {
            undo: () => deleteStudioCollection(created.slug),
            undoneMessage: webT()('strings50n.removedNamed', {
              name: created.name,
            }),
            onUndone: () => {
              setRows((current) =>
                current.filter((row) => row.slug !== created.slug),
              );
              if (router.state.location.pathname === editorPath) {
                void navigate({ to: '/studio/collections' });
              }
            },
          },
        );
        void navigate({
          to: editorRouteFor(created),
          params: { slug: created.slug },
        });
      })
      .catch(() => {
        setBusy(false);
        toast.error(t('studio:toasts.couldNotCreateCollection'));
      });
  };

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const collectionTime = (collection: StudioCollection) => {
      const raw = collection.createdAt ?? collection.releaseDate ?? '';
      const ms = Date.parse(raw);
      return Number.isFinite(ms) ? ms : 0;
    };
    return rows
      .filter(
        (collection) =>
          (filter === 'ALL' || collectionFilterStyle(collection) === filter) &&
          (!normalizedQuery ||
            collection.name.toLowerCase().includes(normalizedQuery) ||
            collection.description?.toLowerCase().includes(normalizedQuery)),
      )
      .sort((a, b) => collectionTime(b) - collectionTime(a));
  }, [filter, query, rows]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        CREATE_STYLES.map((option) => [
          option.id,
          rows.filter(
            (collection) => collectionFilterStyle(collection) === option.id,
          ).length,
        ]),
      ) as Record<CreateStyle, number>,
    [rows],
  );

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout mx-auto flex max-w-5xl flex-col gap-6 px-1 py-2">
        <ViewShell
          title={t('studio:library.collectionsTitle')}
          classes={{ root: 'px-0 pt-0' }}
          actions={
            canCreate ? (
              <div
                className="flex items-center gap-2"
                data-testid="studio-collections-actions"
              >
                <Tooltip content={t('studio:library.newCollection')} side="top">
                  <Button
                    size="icon-sm"
                    onClick={() => {
                      setCreateOpen(true);
                    }}
                    aria-label={t('studio:library.newCollection')}
                  >
                    <PlusIcon size={16} aria-hidden />
                  </Button>
                </Tooltip>
                <OverflowMenu
                  label={t('studio:library.moreCollectionActions')}
                  data-testid="studio-collections-more"
                  items={[
                    {
                      id: 'order',
                      label: t('studio:library.collectionOrderAria'),
                      icon: <ListOrderedIcon size={14} aria-hidden />,
                      onSelect: () => setOrderOpen(true),
                    },
                    {
                      id: 'import-m3u',
                      label: t('studio:m3uImport.action'),
                      icon: <UploadIcon size={14} aria-hidden />,
                      onSelect: () => setImportOpen(true),
                    },
                  ]}
                />
                <CollectionOrderButton
                  hideTrigger
                  open={orderOpen}
                  onOpenChange={setOrderOpen}
                />
              </div>
            ) : undefined
          }
        >
          <Dialog.Root isOpen={createOpen} onClose={closeCreate}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitCreate();
              }}
            >
              <Dialog.Title>
                <span className="inline-flex items-center gap-2">
                  <PlusIcon size={18} aria-hidden />
                  {t('studio:library.newCollection')}
                </span>
              </Dialog.Title>
              <Dialog.Description>
                {t('studio:library.collectionCreateDescription')}
              </Dialog.Description>
              <div className="mt-4 flex flex-col gap-3">
                <Input
                  label={t('library.collectionTitle')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
                <FilterChips
                  items={CREATE_STYLES}
                  selected={style}
                  onChange={(id) => {
                    const next = id as CreateStyle;
                    setStyle(next);
                    // Release-like collections stay private until the artist
                    // publishes; playlists/sets default to public.
                    setVisibility(
                      next === 'ALBUM' || next === 'EP' ? 'PRIVATE' : 'PUBLIC',
                    );
                    if (next !== 'PLAYLIST') {
                      setCollaborative(false);
                    }
                  }}
                  aria-label={t('studio:library.collectionStyle')}
                />
                {style === 'DJ_SET_SERIES' ? (
                  <p className="text-foreground-secondary text-xs">
                    {t('studio:library.djSetSeriesHint')}
                  </p>
                ) : null}
                {style === 'ALBUM' || style === 'EP' ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      type="date"
                      label={t('studio:library.releaseDate')}
                      value={releaseDate}
                      onChange={(event) => setReleaseDate(event.target.value)}
                    />
                    <Input
                      label={t('studio:library.collectionGenres')}
                      value={genres}
                      placeholder={t(
                        'studio:library.collectionGenresPlaceholder',
                      )}
                      onChange={(event) => setGenres(event.target.value)}
                    />
                  </div>
                ) : null}
                <Select
                  label={t('studio:library.visibility')}
                  value={visibility}
                  onValueChange={(value) => {
                    const nextVisibility = value as
                      'PUBLIC' | 'UNLISTED' | 'PRIVATE';
                    setVisibility(nextVisibility);
                    if (nextVisibility !== 'PUBLIC') {
                      setCollaborative(false);
                    }
                  }}
                  options={[
                    {
                      id: 'PUBLIC',
                      label: t('studio:library.visibilityPublic'),
                    },
                    {
                      id: 'UNLISTED',
                      label: t('studio:library.visibilityUnlisted'),
                    },
                    {
                      id: 'PRIVATE',
                      label: t('studio:library.visibilityPrivate'),
                    },
                  ]}
                />
                {style === 'PLAYLIST' ? (
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span>{t('studio:library.othersCanAdd')}</span>
                    <Toggle
                      label={t('studio:library.othersCanAdd')}
                      checked={collaborative}
                      disabled={visibility !== 'PUBLIC'}
                      onChange={setCollaborative}
                    />
                  </div>
                ) : null}
              </div>
              <Dialog.Actions>
                <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
                <Button type="submit" disabled={!name.trim() || busy}>
                  <PlusIcon size={16} aria-hidden className="mr-1.5" />
                  {busy
                    ? t('studio:library.creating')
                    : t('studio:library.create')}
                </Button>
              </Dialog.Actions>
            </form>
          </Dialog.Root>

          <StudioPanel>
            <div
              className="border-border bg-background/40 mb-4 flex flex-col gap-3 rounded-lg border p-3 sm:p-4"
              data-testid="collection-filters"
            >
              <FilterBar
                searchValue={query}
                onSearchChange={setQuery}
                searchPlaceholder={t(
                  'studio:library.searchCollectionsPlaceholder',
                )}
                searchLabel={t('studio:library.searchCollections')}
              />
              <Tabs.Root
                selectedIndex={
                  filter === 'ALL'
                    ? 0
                    : CREATE_STYLES.findIndex(
                        (option) => option.id === filter,
                      ) + 1
                }
                onChange={(index) => {
                  if (index === 0) {
                    setFilter('ALL');
                    return;
                  }
                  const option = CREATE_STYLES[index - 1];
                  if (option) {
                    setFilter(option.id);
                  }
                }}
              >
                <Tabs.List
                  aria-label={t('studio:library.collectionTypes')}
                  className="flex-wrap"
                >
                  <Tabs.Tab>
                    <TabLabel
                      icon={<LibraryIcon size={16} />}
                      count={rows.length}
                    >
                      {t('studio:library.collectionTabs.all')}
                    </TabLabel>
                  </Tabs.Tab>
                  {CREATE_STYLES.map((option) => (
                    <Tabs.Tab key={option.id}>
                      <TabLabel icon={option.icon} count={counts[option.id]}>
                        {t(COLLECTION_TAB_KEYS[option.id])}
                      </TabLabel>
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
              </Tabs.Root>
            </div>
            {loading ? (
              <PageLoading label={t('settingsBody.loading')} />
            ) : loadError && rows.length === 0 ? (
              <PageError
                title={t('studio:library.collectionsLoadError')}
                description={loadError}
                onRetry={() => {
                  setLoading(true);
                  reload();
                }}
              />
            ) : rows.length === 0 ? (
              <PageEmpty
                title={
                  canCreate
                    ? t('studio:library.collectionsEmptyTitle')
                    : t('studio:library.collectionsEmptySavedTitle')
                }
                description={
                  canCreate
                    ? t('studio:library.collectionsEmptyDescription')
                    : t('studio:library.collectionsEmptySavedDescription')
                }
                action={
                  canCreate ? (
                    <Tooltip
                      content={t('studio:library.newCollection')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        onClick={() => setCreateOpen(true)}
                        aria-label={t('studio:library.newCollection')}
                      >
                        <PlusIcon size={16} aria-hidden />
                      </Button>
                    </Tooltip>
                  ) : (
                    <ButtonLink to="/discover" size="sm" variant="secondary">
                      {t('studio:library.browseDiscover')}
                    </ButtonLink>
                  )
                }
              />
            ) : filteredRows.length === 0 ? (
              <PageEmpty
                title={t('studio:library.collectionsNoMatch')}
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery('');
                      setFilter('ALL');
                    }}
                  >
                    {t('studio:library.clearFilters')}
                  </Button>
                }
              />
            ) : (
              <ul className="divide-border divide-y">
                {filteredRows.map((c) => (
                  <li
                    key={c.slug}
                    className="flex items-center gap-3 py-3 text-sm first:pt-0 last:pb-0"
                  >
                    <Link
                      to={editorRouteFor(c)}
                      params={{ slug: c.slug }}
                      tabIndex={-1}
                      aria-hidden
                      className="shrink-0"
                      data-testid="studio-collection-cover-link"
                    >
                      <MediaArtwork
                        src={c.coverUrl}
                        thumbSrc={c.coverThumbUrl}
                        alt=""
                        seed={c.slug}
                        size="thumb"
                        className="border-border rounded-lg border shadow-sm"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={editorRouteFor(c)}
                        params={{ slug: c.slug }}
                        className="font-medium hover:underline"
                      >
                        {c.name}
                      </Link>
                      <p className="text-foreground-secondary text-xs">
                        {collectionRowMeta(
                          c,
                          collectionStyleLabel(collectionStyle(c)),
                          t,
                        )}
                      </p>
                    </div>
                    <Tooltip
                      content={t('studio:studioCollectionsViewText.play')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="text"
                        aria-label={t('studio:library.playNamed', {
                          name: c.name,
                        })}
                        disabled={playingSlug === c.slug}
                        onClick={() => {
                          if (playingSlug) {
                            return;
                          }
                          setPlayingSlug(c.slug);
                          void fetchStudioCollection(c.slug).then((res) => {
                            setPlayingSlug(null);
                            const loadReason =
                              res.meta.source === 'api'
                                ? (res.meta.reason ?? null)
                                : null;
                            if (loadReason) {
                              toast.error(
                                t(
                                  'streamManagerStates.couldNotLoadCollection',
                                  {
                                    reason: loadReason,
                                  },
                                ),
                              );
                              return;
                            }
                            const playables = (res.data.items ?? [])
                              .map((item) =>
                                collectionItemPlayable(item, 'You'),
                              )
                              .filter(
                                (item): item is TahtiPlayable => item !== null,
                              );
                            if (playables.length === 0) {
                              toast.error(t('studio:library.nothingPlayable'));
                              return;
                            }
                            const [head, ...rest] = playables;
                            if (head) {
                              play(head, { enqueueRest: rest });
                            }
                          });
                        }}
                      >
                        <PlayIcon size={16} aria-hidden />
                      </Button>
                    </Tooltip>
                    <EditIconLink
                      to={editorRouteFor(c)}
                      params={{ slug: c.slug }}
                      search={{ edit: true }}
                      variant="text"
                      label={t('studio:library.editNamed', { name: c.name })}
                    />
                    <StudioCollectionMoreMenu
                      col={c}
                      kindLabel={menuKindLabel(c)}
                      onDeleted={() =>
                        setRows((current) =>
                          current.filter((row) => row.slug !== c.slug),
                        )
                      }
                      onChanged={(next) =>
                        setRows((current) =>
                          current.map((row) =>
                            row.slug === next.slug
                              ? {
                                  ...row,
                                  visibility: next.visibility,
                                  isPublic: next.isPublic,
                                  style: next.style ?? row.style,
                                }
                              : row,
                          ),
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </StudioPanel>
          <SubscribedCollections />
          <WebM3uImportDialog
            isOpen={importOpen}
            onClose={() => setImportOpen(false)}
            onImported={(created) => setRows((prev) => [created, ...prev])}
          />
        </ViewShell>
      </div>
    </StudioGate>
  );
}
