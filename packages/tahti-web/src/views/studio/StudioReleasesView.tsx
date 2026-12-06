import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import {
  BarChart3Icon,
  Disc3Icon,
  DiscAlbumIcon,
  ExternalLinkIcon,
  FileUpIcon,
  LibraryIcon,
  Link2Icon,
  MoreHorizontalIcon,
  PlusIcon,
  Share2Icon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  CopyButton,
  Dialog,
  EditIconLink,
  ExternalLink,
  FilterBar,
  FilterChips,
  Input,
  MediaArtwork,
  OverflowMenu,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  createStudioRelease,
  deleteStudioRelease,
  fetchStudioReleases,
  patchStudioReleaseVisual,
} from '../../api/studio';
import type { StudioRelease } from '../../api/studio-types';
import {
  CREATE_ACTION_CLASS,
  CreateActionLabel,
} from '../../components/CreateActionLabel';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { SourceServiceIcon } from '../../components/SourceServiceIcon';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import {
  RELEASE_TYPE_LABEL_KEYS,
  releaseStateLabel,
  releaseTypeLabel,
} from '../../lib/releaseLabels';
import { resolveNewReleaseVisualizer } from '../../lib/releaseVisualizer';
import { toastWithUndo } from '../../lib/undoToast';
import { ReleaseCsvImportButton } from './ReleaseCsvImportButton';
import { ReleasePinButton } from './ReleasePinButton';

const RELEASE_TYPE_DEFS = [
  {
    id: 'SINGLE',
    labelKey: RELEASE_TYPE_LABEL_KEYS.SINGLE,
    icon: <DiscAlbumIcon size={18} aria-hidden />,
  },
  {
    id: 'EP',
    labelKey: RELEASE_TYPE_LABEL_KEYS.EP,
    icon: <DiscAlbumIcon size={18} aria-hidden />,
  },
  {
    id: 'ALBUM',
    labelKey: RELEASE_TYPE_LABEL_KEYS.ALBUM,
    icon: <Disc3Icon size={18} aria-hidden />,
  },
  {
    id: 'COMPILATION',
    labelKey: RELEASE_TYPE_LABEL_KEYS.COMPILATION,
    icon: <LibraryIcon size={18} aria-hidden />,
  },
] as const;

export function StudioReleasesView() {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const releaseTypes = RELEASE_TYPE_DEFS.map((item) => ({
    id: item.id,
    label: t(item.labelKey),
    icon: item.icon,
  }));
  const [releases, setReleases] = useState<StudioRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [openMoreId, setOpenMoreId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('SINGLE');
  const [releaseDate, setReleaseDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [creating, setCreating] = useState(false);
  const search = useSearch({ strict: false }) as {
    create?: boolean;
    q?: string;
  };
  const [query, setQuery] = useState(() => search.q ?? '');

  useEffect(() => {
    if (search.create) {
      setCreateOpen(true);
    }
  }, [search.create]);

  useEffect(() => {
    const nextQ = query.trim() || undefined;
    if ((search.q ?? undefined) === nextQ) {
      return;
    }
    void navigate({
      to: '/studio/releases',
      search: (prev) => ({
        ...prev,
        q: nextQ,
        create: search.create || undefined,
      }),
      replace: true,
    });
  }, [navigate, query, search.create, search.q]);

  const reload = () => {
    void fetchStudioReleases().then((res) => {
      setReleases(res.data.releases);
      setLoadError(
        res.meta.source === 'api' ? (res.meta.reason ?? null) : null,
      );
      setLoading(false);
    });
  };

  useEffect(() => {
    reload();
  }, []);

  const filteredReleases = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return releases;
    }
    return releases.filter((release) =>
      release.title.toLowerCase().includes(needle),
    );
  }, [releases, query]);

  const closeCreate = () => {
    setCreateOpen(false);
    setTitle('');
    setType('SINGLE');
    setReleaseDate(new Date().toISOString().slice(0, 10));
    setCreating(false);
  };

  const create = async () => {
    setCreating(true);
    const r = await createStudioRelease({
      title: title.trim(),
      type,
      releaseDate,
    });
    setCreating(false);
    if (!r.ok) {
      toast.error(r.error);
      return;
    }
    const visualResult = await patchStudioReleaseVisual(
      r.data.id,
      resolveNewReleaseVisualizer(),
    );
    if (!visualResult.ok) {
      toast.error(i18n.t('studio:toasts.releaseCreatedVisualizerFailed'));
    }
    const created = r.data;
    toastWithUndo(
      t('studio:studioReleases.createdToast', { title: created.title }),
      {
        undo: () => deleteStudioRelease(created.id),
        undoneMessage: t('studio:studioReleases.removedToast', {
          title: created.title,
        }),
        onUndone: () =>
          setReleases((current) =>
            current.filter((release) => release.id !== created.id),
          ),
      },
    );
    closeCreate();
    reload();
  };

  const secondaryActions = (r: (typeof filteredReleases)[number]) => (
    <>
      <Tooltip content={t('studio:studioReleases.stats')} side="top">
        <ButtonLink
          to="/studio/releases/$id"
          params={{ id: r.id }}
          search={{ tab: 'stats' }}
          size="icon-sm"
          variant="text"
          aria-label={t('studio:studioReleases.statsFor', {
            title: r.title,
          })}
        >
          <BarChart3Icon size={16} aria-hidden />
        </ButtonLink>
      </Tooltip>
      <CopyButton
        text={`${window.location.origin}/r/${r.smartLinkSlug}`}
        size="icon-sm"
        variant="text"
        aria-label={t('studio:studioReleases.copySmartlink', {
          title: r.title,
        })}
      />
      {r.smartLinkTargets?.bandcamp ? (
        <Tooltip content={t('studio:studioReleases.openBandcamp')} side="top">
          <ExternalLink
            href={r.smartLinkTargets.bandcamp}
            className="border-border size-8 justify-center overflow-hidden rounded border no-underline"
            aria-label={t('studio:studioReleases.openBandcampItem', {
              title: r.title,
            })}
          >
            <SourceServiceIcon id="bandcamp" size="detail" />
          </ExternalLink>
        </Tooltip>
      ) : null}
    </>
  );

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout mx-auto flex max-w-5xl flex-col gap-6 px-1 py-2">
        <ViewShell
          title={t('studio:studioReleases.title')}
          classes={{ root: 'px-0 pt-0' }}
          actions={
            <div
              className="flex items-center gap-2"
              data-testid="studio-releases-actions"
            >
              <Button
                size="sm"
                className={CREATE_ACTION_CLASS}
                onClick={() => setCreateOpen(true)}
              >
                <CreateActionLabel
                  label={t('studio:studioReleases.newRelease')}
                />
              </Button>
              <OverflowMenu
                label={t('studio:studioReleases.moreActions')}
                data-testid="studio-releases-more"
                items={[
                  {
                    id: 'smartlinks',
                    label: t('studio:library.tabSmartLinks'),
                    icon: <Link2Icon size={14} aria-hidden />,
                    onSelect: () => {
                      void navigate({ to: '/studio/smartlinks' });
                    },
                  },
                  {
                    id: 'csv',
                    label: t('studio:releaseCsvImportButton.importFromCsv'),
                    icon: <FileUpIcon size={14} aria-hidden />,
                    onSelect: () => setCsvOpen(true),
                  },
                ]}
              />
              <ReleaseCsvImportButton
                hideTrigger
                open={csvOpen}
                onOpenChange={setCsvOpen}
                onImported={reload}
              />
            </div>
          }
        >
          <Dialog.Root isOpen={createOpen} onClose={closeCreate}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void create();
              }}
            >
              <Dialog.Title>
                <span className="inline-flex items-center gap-2">
                  <PlusIcon size={18} aria-hidden />
                  {t('studio:studioReleases.newRelease')}
                </span>
              </Dialog.Title>
              <div className="mt-4 flex flex-col gap-3">
                <Input
                  label={t('studio:studioReleases.fieldTitle')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
                <FilterChips
                  items={releaseTypes}
                  selected={type}
                  onChange={setType}
                  aria-label={t('studio:studioReleases.releaseType')}
                />
                <Input
                  type="date"
                  label={t('studio:studioReleases.releaseDate')}
                  value={releaseDate}
                  onChange={(event) => setReleaseDate(event.target.value)}
                />
              </div>
              <Dialog.Actions>
                <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
                <Button
                  type="submit"
                  disabled={creating || !title.trim() || !releaseDate}
                >
                  <PlusIcon size={16} aria-hidden className="mr-1.5" />
                  {creating
                    ? t('studio:studioReleases.creating')
                    : t('studio:studioReleases.create')}
                </Button>
              </Dialog.Actions>
            </form>
          </Dialog.Root>

          <StudioPanel>
            {loading ? (
              <PageLoading label={t('settingsBody.loading')} />
            ) : loadError && releases.length === 0 ? (
              <PageError
                title={t('studio:studioReleases.loadError')}
                description={loadError}
                onRetry={() => {
                  setLoading(true);
                  reload();
                }}
              />
            ) : releases.length === 0 ? (
              <PageEmpty
                title={t('studio:studioReleases.emptyTitle')}
                description={t('studio:studioReleases.emptyDescription')}
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    className="gap-1.5"
                    onClick={() => setCreateOpen(true)}
                  >
                    <PlusIcon size={16} aria-hidden />
                    {t('studio:studioReleases.newRelease')}
                  </Button>
                }
              />
            ) : (
              <>
                <div
                  className="border-border bg-background/40 mb-4 flex flex-col gap-3 rounded-lg border p-3 sm:p-4"
                  data-testid="release-filters"
                >
                  <FilterBar
                    className="max-w-sm"
                    searchValue={query}
                    onSearchChange={setQuery}
                    searchLabel={t('studio:studioReleases.searchAria')}
                    searchPlaceholder={t(
                      'studio:studioReleases.searchPlaceholder',
                    )}
                    searchTone="secondary"
                  />
                </div>
                {filteredReleases.length === 0 ? (
                  <PageEmpty
                    title={t('studio:studioReleases.noMatch', {
                      query: query.trim(),
                    })}
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setQuery('')}
                      >
                        {t('actions.clearSearch')}
                      </Button>
                    }
                  />
                ) : (
                  <ul className="divide-border divide-y">
                    {filteredReleases.map((r) => (
                      <li
                        key={r.id}
                        className="flex flex-wrap items-center gap-2 py-3 text-sm first:pt-0 last:pb-0"
                      >
                        <MediaArtwork
                          src={r.artworkUrl}
                          alt=""
                          seed={r.id}
                          size="thumb"
                          className="size-10 shrink-0 rounded"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to="/studio/releases/$id"
                            params={{ id: r.id }}
                            className="font-medium hover:underline"
                          >
                            {r.title}
                          </Link>
                          <p className="text-foreground-secondary truncate text-xs">
                            {releaseTypeLabel(r.type, t)},{' '}
                            {releaseStateLabel(r.state, t)}
                            {typeof r._count?.tracks === 'number'
                              ? `, ${t('studio:studioReleases.tracksCount', { count: r._count.tracks })}`
                              : ''}
                            {r.pinnedAt
                              ? `, ${t('studio:studioReleases.pinnedToProfile')}`
                              : ''}
                            {' · '}
                            <code className="text-foreground-secondary">
                              /r/{r.smartLinkSlug}
                            </code>
                          </p>
                        </div>
                        <EditIconLink
                          to="/studio/releases/$id"
                          params={{ id: r.id }}
                          search={{ edit: true }}
                          variant="text"
                          label={t('studio:studioReleases.editItem', {
                            title: r.title,
                          })}
                        />
                        {/* Phones keep the row to edit + more; these move into the more row. */}
                        <span className="hidden sm:contents">
                          {secondaryActions(r)}
                        </span>
                        <Tooltip
                          content={
                            openMoreId === r.id
                              ? t('studio:actions.less')
                              : t('actions.more')
                          }
                          side="top"
                        >
                          <Button
                            size="icon-sm"
                            variant="text"
                            aria-label={t('studio:studioReleases.moreFor', {
                              action:
                                openMoreId === r.id
                                  ? t('studio:actions.less')
                                  : t('actions.more'),
                              title: r.title,
                            })}
                            onClick={() =>
                              setOpenMoreId((id) => (id === r.id ? null : r.id))
                            }
                          >
                            <MoreHorizontalIcon size={16} aria-hidden />
                          </Button>
                        </Tooltip>
                        {openMoreId === r.id && (
                          <div className="flex w-full flex-wrap gap-2 pt-1">
                            <span className="contents sm:hidden">
                              {secondaryActions(r)}
                            </span>
                            <ReleasePinButton
                              release={r}
                              onChange={(pinnedAt) =>
                                setReleases((list) =>
                                  list.map((x) =>
                                    x.id === r.id ? { ...x, pinnedAt } : x,
                                  ),
                                )
                              }
                            />
                            <Tooltip
                              content={t('studio:studioReleases.publicLink')}
                              side="top"
                            >
                              <ButtonLink
                                to="/r/$slug"
                                params={{ slug: r.smartLinkSlug }}
                                size="icon-sm"
                                variant="text"
                                aria-label={t(
                                  'studio:studioReleases.publicLinkAria',
                                )}
                              >
                                <ExternalLinkIcon size={16} aria-hidden />
                              </ButtonLink>
                            </Tooltip>
                            <Tooltip
                              content={t('studio:studioReleases.distribution')}
                              side="top"
                            >
                              <ButtonLink
                                to="/studio/distribution"
                                size="icon-sm"
                                variant="text"
                                aria-label={t(
                                  'studio:studioReleases.distributionAria',
                                )}
                              >
                                <Share2Icon size={16} aria-hidden />
                              </ButtonLink>
                            </Tooltip>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </StudioPanel>
        </ViewShell>
      </div>
    </StudioGate>
  );
}
