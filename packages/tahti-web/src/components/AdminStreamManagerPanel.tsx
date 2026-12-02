import {
  ChevronDownIcon,
  ChevronUpIcon,
  ExternalLinkIcon,
  EyeIcon,
  PauseIcon,
  PlayIcon,
  PowerIcon,
  RefreshCw,
  RotateCwIcon,
  SkipForwardIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonAnchor,
  Dialog,
  ImageReveal,
  Loader,
  Tooltip,
} from '@tahti-player/ui';

import {
  fetchAdminStreams,
  forceStreamOffline,
  pauseStream,
  restartStream,
  resumeStream,
  skipStreamTrack,
  type AdminLiveStreamRow,
} from '../api/admin';
import {
  fetchChannelManageStats,
  type ChannelManageStats,
} from '../api/broadcast';
import { dateLocaleTag } from '../lib/locale';
import { ConfirmDialog } from './ConfirmDialog';
import { PageEmpty, PageLoading } from './PageStates';
import { StudioPanel } from './StudioPanel';

type StreamAction = (
  streamSlug: string,
) => Promise<{ ok: true } | { ok: false; error: string }>;

type PendingStreamConfirm = {
  slug: string;
  title: string;
  description: string;
  confirmLabel: string;
  action: StreamAction;
  destructive?: boolean;
};

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${remainingSeconds}s`;
}

export function AdminStreamManagerPanel({
  showHeading = true,
}: {
  showHeading?: boolean;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [streams, setStreams] = useState<AdminLiveStreamRow[]>([]);
  const [streamStats, setStreamStats] = useState<
    Record<string, ChannelManageStats>
  >({});
  const [loading, setLoading] = useState(true);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [detailsStream, setDetailsStream] = useState<AdminLiveStreamRow | null>(
    null,
  );
  const [streamsOpen, setStreamsOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingStreamConfirm | null>(null);

  const reload = useCallback(() => {
    setRefreshing(true);
    void fetchAdminStreams().then(async (result) => {
      setStreams(result.data);
      const stats = await Promise.allSettled(
        result.data.map(async (stream) => {
          const response = await fetchChannelManageStats(stream.slug);
          return response.data ? ([stream.slug, response.data] as const) : null;
        }),
      );
      setStreamStats(
        Object.fromEntries(
          stats.flatMap((entry) =>
            entry.status === 'fulfilled' && entry.value ? [entry.value] : [],
          ),
        ),
      );
      setMessage(
        result.meta.reason && result.data.length === 0
          ? i18n.t('admin:adminStreamManagerPanelBatch32.unableToLoadStreams', {
              reason: result.meta.reason,
            })
          : null,
      );
      setLoading(false);
      setRefreshing(false);
    });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const execute = (slug: string, action: StreamAction) => {
    setBusySlug(slug);
    void action(slug).then((result) => {
      setBusySlug(null);
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      setMessage(null);
      reload();
    });
  };

  const run = (
    slug: string,
    action: StreamAction,
    confirm?: Omit<PendingStreamConfirm, 'slug' | 'action'>,
  ) => {
    if (confirm) {
      setPendingConfirm({ slug, action, ...confirm });
      return;
    }
    execute(slug, action);
  };

  const streamList = loading ? (
    <PageLoading label={t('admin:loading.loadingStreams')} />
  ) : streams.length === 0 ? (
    <PageEmpty title={t('admin:empties.noLiveChannels')} />
  ) : (
    <ul className="divide-border divide-y">
      {streams.map((stream) => (
        <li
          key={stream.slug}
          className="odd:bg-background-secondary/35 px-3 py-3 first:pt-0 last:pb-0 even:bg-transparent"
        >
          {(() => {
            const stats = streamStats[stream.slug];
            return (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="bg-background border-border flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border text-sm font-bold">
                    <ImageReveal
                      src={stream.thumbnailUrl ?? stream.avatarUrl ?? undefined}
                      alt=""
                      className="size-full"
                      placeholder={
                        <span>
                          {stream.artistName.slice(0, 2).toUpperCase()}
                        </span>
                      }
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">
                      {stream.artistName}
                      {stream.isRotation && (
                        <span className="text-foreground-secondary font-normal">
                          {' '}
                          {t(
                            'admin:adminStreamManagerPanelBatch32.rotationTag',
                          )}
                        </span>
                      )}
                    </div>
                    <div className="text-foreground-secondary truncate text-xs">
                      {t(
                        'admin:adminStreamManagerPanelBatch32.slugTotalDuration',
                        {
                          slug: stream.slug,
                          duration: formatDuration(
                            stats?.liveDurationSec ?? stream.elapsedSec,
                          ),
                        },
                      )}
                    </div>
                    {stats ? (
                      <div className="text-foreground-secondary mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        <span>
                          {t('admin:adminStreamManagerPanelBatch32.listeners', {
                            count: stats.listeners,
                            formatted:
                              stats.listeners.toLocaleString(dateLocaleTag()),
                          })}
                        </span>
                        <span>
                          {t('admin:adminStreamManagerPanelBatch32.peak', {
                            formatted:
                              stats.listenerPeak.toLocaleString(
                                dateLocaleTag(),
                              ),
                          })}
                        </span>
                        {stats.rotationTrackCount === 0 ? (
                          <span className="text-accent-yellow-strong">
                            {t(
                              'admin:adminStreamManagerPanelBatch32.rotationEmpty',
                            )}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="ml-auto flex shrink-0 items-center gap-1">
                    {stream.hlsUrl ? (
                      <Tooltip content={t('admin:tooltips.listen')} side="top">
                        <ButtonAnchor
                          href={stream.hlsUrl}
                          target="_blank"
                          rel="noreferrer"
                          size="icon-sm"
                          variant="text"
                          aria-label={t(
                            'admin:adminStreamManagerPanelLabels.listenToArtistname',
                            { artistName: stream.artistName },
                          )}
                        >
                          <ExternalLinkIcon size={14} aria-hidden />
                        </ButtonAnchor>
                      </Tooltip>
                    ) : null}
                    <Tooltip content={t('admin:tooltips.details')} side="top">
                      <Button
                        size="icon-sm"
                        variant="text"
                        aria-label={t(
                          'admin:adminStreamManagerPanelLabels.showDetailsForArtistname',
                          { artistName: stream.artistName },
                        )}
                        onClick={() => setDetailsStream(stream)}
                      >
                        <EyeIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                    <Tooltip
                      content={t('admin:tooltips.restartStream')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'admin:adminStreamManagerPanelLabels.restartArtistname',
                          { artistName: stream.artistName },
                        )}
                        disabled={busySlug === stream.slug}
                        onClick={() =>
                          run(stream.slug, restartStream, {
                            title: t(
                              'admin:adminStreamManagerPanelLabels.restartAudioForSlug',
                              { slug: stream.slug },
                            ),
                            description: t(
                              'admin:adminStreamManagerPanelBatch32.restartDescription',
                            ),
                            confirmLabel: t(
                              'admin:adminStreamManagerPanelFields.restart',
                            ),
                          })
                        }
                      >
                        <RotateCwIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                    <Tooltip
                      content={t('admin:tooltips.skipCurrentItem')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'admin:adminStreamManagerPanelLabels.skipArtistname',
                          { artistName: stream.artistName },
                        )}
                        disabled={busySlug === stream.slug}
                        onClick={() => run(stream.slug, skipStreamTrack)}
                      >
                        <SkipForwardIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                    <Tooltip
                      content={t('admin:tooltips.pauseStream')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'admin:adminStreamManagerPanelLabels.pauseArtistname',
                          { artistName: stream.artistName },
                        )}
                        disabled={busySlug === stream.slug}
                        onClick={() => run(stream.slug, pauseStream)}
                      >
                        <PauseIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                    <Tooltip
                      content={t('admin:tooltips.resumeStream')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'admin:adminStreamManagerPanelLabels.resumeArtistname',
                          { artistName: stream.artistName },
                        )}
                        disabled={busySlug === stream.slug}
                        onClick={() => run(stream.slug, resumeStream)}
                      >
                        <PlayIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                    <Tooltip
                      content={t('admin:tooltips.forceOffline')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="text"
                        aria-label={t(
                          'admin:adminStreamManagerPanelLabels.takeArtistnameOffline',
                          { artistName: stream.artistName },
                        )}
                        disabled={busySlug === stream.slug}
                        onClick={() =>
                          run(stream.slug, forceStreamOffline, {
                            title: t(
                              'admin:adminStreamManagerPanelLabels.forceSlugOffline',
                              { slug: stream.slug },
                            ),
                            description: i18n.t('admin:batch52.endsBroadcast'),
                            confirmLabel: t(
                              'admin:adminStreamManagerPanelFields.takeOffline',
                            ),
                            destructive: true,
                          })
                        }
                      >
                        <PowerIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              </>
            );
          })()}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {showHeading ? (
        <StudioPanel
          title={t('admin:adminStreamManagerPanelLabels.liveStreamsLength', {
            length: streams.length,
          })}
          description={t(
            'admin:adminStreamManager.monitorActiveChannelsAndControl',
          )}
          action={
            <div className="flex items-center gap-1">
              <Tooltip
                content={
                  streamsOpen
                    ? t('admin:adminStreamManagerPanelStates.collapseStreams')
                    : t('admin:adminStreamManagerPanelStates.expandStreams')
                }
                side="top"
              >
                <Button
                  type="button"
                  size="icon-sm"
                  variant="text"
                  aria-label={
                    streamsOpen
                      ? t(
                          'admin:adminStreamManagerPanelStates.collapseLiveStreams',
                        )
                      : t(
                          'admin:adminStreamManagerPanelStates.expandLiveStreams',
                        )
                  }
                  aria-expanded={streamsOpen}
                  onClick={() => setStreamsOpen((open) => !open)}
                >
                  {streamsOpen ? (
                    <ChevronUpIcon size={16} aria-hidden />
                  ) : (
                    <ChevronDownIcon size={16} aria-hidden />
                  )}
                </Button>
              </Tooltip>
              <Tooltip
                content={t('admin:tooltips.refreshLiveStreams')}
                side="top"
              >
                <Button
                  type="button"
                  size="icon-sm"
                  variant="text"
                  aria-label={t('admin:adminStreamManager.refreshLiveStreams')}
                  disabled={refreshing}
                  onClick={reload}
                >
                  {refreshing ? (
                    <Loader size="sm" />
                  ) : (
                    <RefreshCw size={16} aria-hidden />
                  )}
                </Button>
              </Tooltip>
            </div>
          }
        >
          {message && (
            <p className="text-foreground-secondary mb-3 text-sm" role="status">
              {message}
            </p>
          )}
          {streamsOpen ? (
            streamList
          ) : (
            <p className="text-foreground-secondary text-sm">
              {t('admin:adminStreamManager.streamListCollapsedExpandTo')}
            </p>
          )}
        </StudioPanel>
      ) : (
        <>
          {message && (
            <p className="text-foreground-secondary mb-3 text-sm" role="status">
              {message}
            </p>
          )}
          {streamsOpen ? (
            streamList
          ) : (
            <p className="text-foreground-secondary text-sm">
              {t('admin:adminStreamManager.streamListCollapsedExpandTo')}
            </p>
          )}
        </>
      )}
      <Dialog.Root
        isOpen={detailsStream !== null}
        onClose={() => setDetailsStream(null)}
        className="max-w-lg"
      >
        {detailsStream ? (
          <>
            <Dialog.Title>{detailsStream.artistName}</Dialog.Title>
            <Dialog.Description>
              {t('admin:adminStreamManagerPanelBatch32.detailsDescription', {
                slug: detailsStream.slug,
              })}
            </Dialog.Description>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-foreground-secondary">
                {t('admin:adminStreamManager.username')}
              </dt>
              <dd>{detailsStream.username}</dd>
              <dt className="text-foreground-secondary">
                {t('admin:adminStreamManager.duration')}
              </dt>
              <dd>{formatDuration(detailsStream.elapsedSec)}</dd>
              {streamStats[detailsStream.slug] ? (
                <>
                  <dt className="text-foreground-secondary">
                    {t('admin:adminStreamManager.listeners')}
                  </dt>
                  <dd>
                    {streamStats[detailsStream.slug]!.listeners.toLocaleString(
                      dateLocaleTag(),
                    )}
                  </dd>
                  <dt className="text-foreground-secondary">
                    {t('admin:adminStreamManager.listenerPeak')}
                  </dt>
                  <dd>
                    {streamStats[
                      detailsStream.slug
                    ]!.listenerPeak.toLocaleString(dateLocaleTag())}
                  </dd>
                </>
              ) : null}
              <dt className="text-foreground-secondary">
                {t('admin:adminStreamManager.mode')}
              </dt>
              <dd>
                {detailsStream.isRotation
                  ? t('admin:adminStreamManagerPanelStates.rotation')
                  : t('admin:adminStreamManagerPanelStates.liveBroadcast')}
              </dd>
              {detailsStream.goneLiveAt ? (
                <>
                  <dt className="text-foreground-secondary">
                    {t('admin:adminStreamManager.started')}
                  </dt>
                  <dd>
                    {new Date(detailsStream.goneLiveAt).toLocaleString(
                      dateLocaleTag(),
                    )}
                  </dd>
                </>
              ) : null}
              {detailsStream.hlsUrl ? (
                <>
                  <dt className="text-foreground-secondary">
                    {t('admin:adminStreamManager.stream')}
                  </dt>
                  <dd className="min-w-0 break-all">{detailsStream.hlsUrl}</dd>
                </>
              ) : null}
            </dl>
            <Dialog.Actions>
              <Dialog.Close>{t('admin:adminStreamManager.close')}</Dialog.Close>
              <ButtonAnchor
                href={`/c/${detailsStream.slug}`}
                target="_blank"
                rel="noreferrer"
                variant="secondary"
              >
                {t('actions.openChannel')}
              </ButtonAnchor>
            </Dialog.Actions>
          </>
        ) : null}
      </Dialog.Root>
      <ConfirmDialog
        isOpen={pendingConfirm !== null}
        title={pendingConfirm?.title ?? t('actions.confirm')}
        description={pendingConfirm?.description ?? ''}
        confirmLabel={pendingConfirm?.confirmLabel}
        destructive={pendingConfirm?.destructive}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const pending = pendingConfirm;
          setPendingConfirm(null);
          if (!pending) {
            return;
          }
          execute(pending.slug, pending.action);
        }}
      />
    </>
  );
}
