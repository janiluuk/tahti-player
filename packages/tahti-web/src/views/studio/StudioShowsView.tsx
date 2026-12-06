import { Link, useNavigate } from '@tanstack/react-router';
import { MicIcon, PlusIcon, RadioIcon, UploadIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  Dialog,
  FilterBar,
  FilterChips,
  Input,
  MediaArtwork,
  Textarea,
  Toggle,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import { patchBroadcastPreflight } from '../../api/broadcast';
import {
  createShowSeries,
  fetchEpisodesForShow,
  fetchShowSeries,
  type ShowMode,
  type StudioEpisode,
  type StudioShowSeries,
} from '../../api/shows';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { ShowImagePicker } from '../../components/ShowImagePicker';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { studioT } from '../../lib/webT';

export function StudioShowsView() {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const [shows, setShows] = useState<StudioShowSeries[]>([]);
  const [episodeCounts, setEpisodeCounts] = useState<Record<string, number>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [backdropUrl, setBackdropUrl] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [backdropFile, setBackdropFile] = useState<File | null>(null);
  const [intervalHours, setIntervalHours] = useState<1 | 2>(1);
  const [mode, setMode] = useState<ShowMode>('SERIES');
  const [autoPublish, setAutoPublish] = useState(true);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');

  const filteredShows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return shows;
    }
    return shows.filter((show) =>
      [show.title, show.description, show.scheduleNote].some((text) =>
        text?.toLowerCase().includes(normalizedQuery),
      ),
    );
  }, [query, shows]);

  const reload = () => {
    setLoading(true);
    void fetchShowSeries().then(async (res) => {
      setShows(res.data);
      setLoadError(
        res.meta.source === 'api' ? (res.meta.reason ?? null) : null,
      );
      const counts: Record<string, number> = {};
      await Promise.all(
        res.data.map(async (s) => {
          const eps = await fetchEpisodesForShow(s.id);
          counts[s.id] = eps.data.length;
        }),
      );
      setEpisodeCounts(counts);
      setLoading(false);
    });
  };

  useEffect(() => {
    reload();
  }, []);

  const create = async () => {
    if (!title.trim()) {
      return;
    }
    setBusy(true);
    const r = await createShowSeries({
      title: title.trim(),
      description: description.trim(),
      intervalHours,
      mode,
      autoPublish,
      coverUrl: thumbnailUrl.trim() || null,
      backdropUrl: backdropUrl.trim() || null,
    });
    setBusy(false);
    if (!r.ok) {
      toast.error(r.error);
      return;
    }
    if (r.data.mode === 'SERIES') {
      await patchBroadcastPreflight({ seriesId: r.data.id });
    }
    setCreateOpen(false);
    setTitle('');
    setDescription('');
    setThumbnailUrl('');
    setBackdropUrl('');
    setThumbnailFile(null);
    setBackdropFile(null);
    setAutoPublish(true);
    void navigate({ to: '/studio/shows/$id', params: { id: r.data.id } });
  };

  return (
    <StudioGate>
      <div className="studio-page-layout mx-auto flex max-w-5xl flex-col gap-6 px-1 py-2">
        <ViewShell
          title={t('studio:studioShows.title')}
          classes={{ root: 'px-0 pt-0' }}
          actions={
            <Tooltip content={t('studio:studioShows.newShow')} side="top">
              <Button
                size="icon-sm"
                onClick={() => setCreateOpen(true)}
                aria-label={t('studio:studioShows.newShow')}
              >
                <PlusIcon size={16} aria-hidden />
              </Button>
            </Tooltip>
          }
        >
          <Dialog.Root isOpen={createOpen} onClose={() => setCreateOpen(false)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void create();
              }}
            >
              <Dialog.Title>
                <span className="inline-flex items-center gap-2">
                  <RadioIcon size={18} aria-hidden />
                  {t('studio:studioShows.createTitle')}
                </span>
              </Dialog.Title>
              <Dialog.Description>
                {t('studio:studioShows.createDescription')}
              </Dialog.Description>
              <div className="mt-4 flex flex-col gap-3">
                <Input
                  label={t('studio:studioShows.showTitle')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
                <Textarea
                  submitOnModEnter
                  label={t('studio:studioShows.description')}
                  tone="secondary"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder={t('studio:studioShows.descriptionPlaceholder')}
                />
                <ShowImagePicker
                  label={t('studio:studioShowsView.showThumbnail')}
                  description={t('studio:studioShowsView.jpegPngWebpOrGif')}
                  value={thumbnailUrl}
                  file={thumbnailFile}
                  onFile={(file) => {
                    setThumbnailFile(file);
                    setThumbnailUrl(file ? URL.createObjectURL(file) : '');
                  }}
                  onUrlChange={setThumbnailUrl}
                />
                <ShowImagePicker
                  label={t('studio:studioShowsView.showBackdrop')}
                  description={t('studio:studioShowsView.wideJpegPngWebpOr')}
                  value={backdropUrl}
                  file={backdropFile}
                  onFile={(file) => {
                    setBackdropFile(file);
                    setBackdropUrl(file ? URL.createObjectURL(file) : '');
                  }}
                  onUrlChange={setBackdropUrl}
                  slot="wide"
                />
                <div className="border-border bg-background-secondary/30 flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
                  <span>
                    <span className="block font-medium">
                      {t('studio:studioShows.recordDefault')}
                    </span>
                    <span className="text-foreground-secondary block text-xs">
                      {t('studio:studioShows.recordDefaultHint')}
                    </span>
                  </span>
                  <Toggle
                    label={t('studio:studioShows.recordDefault')}
                    checked={autoPublish}
                    onChange={setAutoPublish}
                  />
                </div>
                <FilterChips
                  items={[
                    { id: 'SERIES', label: t('studio:studioShows.modeSeries') },
                    { id: 'SINGLE', label: t('studio:studioShows.modeSingle') },
                  ]}
                  selected={mode}
                  onChange={(id) => setMode(id as ShowMode)}
                  aria-label={t('studio:studioShows.modeAria')}
                />
                {mode === 'SERIES' ? (
                  <FilterChips
                    items={[
                      { id: '1', label: t('studio:studioShows.oneHour') },
                      { id: '2', label: t('studio:studioShows.twoHours') },
                    ]}
                    selected={String(intervalHours)}
                    onChange={(id) => setIntervalHours(Number(id) as 1 | 2)}
                    aria-label={t('studio:studioShows.lengthAria')}
                  />
                ) : null}
              </div>
              <Dialog.Actions>
                <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
                <Button type="submit" disabled={busy || !title.trim()}>
                  {busy
                    ? t('studio:studioShows.creating')
                    : t('studio:studioShows.createShow')}
                </Button>
              </Dialog.Actions>
            </form>
          </Dialog.Root>

          <StudioPanel>
            {loading ? (
              <PageLoading label={t('studio:studioShows.loading')} />
            ) : loadError && shows.length === 0 ? (
              <PageError
                title={t('studio:studioShows.loadError')}
                description={loadError}
                onRetry={reload}
              />
            ) : shows.length === 0 ? (
              <PageEmpty
                title={t('studio:studioShows.emptyTitle')}
                description={t('studio:studioShows.emptyDescription')}
                action={
                  <Tooltip content={t('studio:studioShows.newShow')} side="top">
                    <Button
                      size="icon-sm"
                      variant="secondary"
                      onClick={() => setCreateOpen(true)}
                      aria-label={t('studio:studioShows.newShow')}
                    >
                      <PlusIcon size={16} aria-hidden />
                    </Button>
                  </Tooltip>
                }
              />
            ) : (
              <>
                <FilterBar
                  className="mb-4 max-w-sm"
                  searchValue={query}
                  onSearchChange={setQuery}
                  searchLabel={t('studio:studioShows.searchPlaceholder')}
                  searchPlaceholder={t('studio:studioShows.searchPlaceholder')}
                  searchTone="secondary"
                />
                {filteredShows.length === 0 ? (
                  <PageEmpty
                    title={t('studio:empties.noShowsMatchThisSearch')}
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setQuery('')}
                      >
                        {t('studio:studioShowsView.clearSearch')}
                      </Button>
                    }
                  />
                ) : (
                  <ul className="divide-border divide-y">
                    {filteredShows.map((s) => (
                      <ShowRow
                        key={s.id}
                        show={s}
                        episodeCount={episodeCounts[s.id] ?? 0}
                      />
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

function ShowRow({
  show,
  episodeCount,
}: {
  show: StudioShowSeries;
  episodeCount: number;
}) {
  const { t } = useTranslation(['web', 'studio']);
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
      <MediaArtwork
        size="md"
        src={show.coverUrl}
        alt=""
        seed={show.id}
        className="border-border bg-background-secondary size-20 rounded-lg border"
      />
      <div className="min-w-40 flex-1">
        <Link
          to="/studio/shows/$id"
          params={{ id: show.id }}
          className="font-medium hover:underline"
        >
          {show.title}
        </Link>
        <p className="text-foreground-secondary text-xs">
          Next episode #{show.nextEpisodeNumber}
          {episodeCount
            ? `, ${episodeCount} ${episodeCount === 1 ? 'episode' : 'episodes'}`
            : ''}
          {`, ${show.intervalHours}h slots`}
          {show.scheduleNote ? `, ${show.scheduleNote}` : ''}
          {show.mode === 'SINGLE' ? ', single show' : ', continuing series'}
        </p>
      </div>
      <ButtonLink
        to="/studio/shows/$id"
        params={{ id: show.id }}
        size="sm"
        variant="secondary"
        aria-label={t('studio:studioShowsViewLabels.manageTitle', {
          title: show.title,
        })}
      >
        {t('studio:studioShowsView.manage')}
      </ButtonLink>
    </li>
  );
}

export function episodeStatusLabel(ep: StudioEpisode): string {
  switch (ep.status) {
    case 'PENDING_APPROVAL':
      return studioT()('studio:studioStringsBatch37.episodeNeedsApproval');
    case 'APPROVED':
      return studioT()('studio:studioStringsBatch37.episodeApproved');
    case 'SCHEDULED':
      return studioT()('studio:studioStringsBatch37.episodeScheduled');
    case 'LIVE':
      return studioT()('studio:studioStringsBatch37.episodeLive');
    default:
      return studioT()('studio:studioStringsBatch37.episodeDraft');
  }
}

export function EpisodeSourceIcon({
  source,
}: {
  source: StudioEpisode['source'];
}) {
  return source === 'broadcast' ? (
    <MicIcon size={14} aria-hidden />
  ) : (
    <UploadIcon size={14} aria-hidden />
  );
}
