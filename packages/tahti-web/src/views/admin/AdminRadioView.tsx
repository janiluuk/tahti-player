import { useNavigate, useRouterState } from '@tanstack/react-router';
import {
  ArrowLeftToLineIcon,
  BanIcon,
  BotIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  HistoryIcon,
  ListMusicIcon,
  PauseIcon,
  PlayIcon,
  RadioTowerIcon,
  Settings2Icon,
  XCircleIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, MediaArtwork, Tabs, ViewShell } from '@tahti-player/ui';

import {
  fetchAdminRadio,
  fetchAdminRadioRotation,
  radioMoveToFront,
  radioOptOut,
  radioRemoveOptOut,
  type AdminRadioData,
  type AdminRadioRotationItem,
} from '../../api/admin';
import { fetchRadioStation } from '../../api/client';
import { AdminGate } from '../../components/AdminGate';
import { AdminPageLayout } from '../../components/AdminNav';
import { ListingDate } from '../../components/ListingDate';
import { MulticastSection } from '../../components/MulticastSection';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';
import { usePlayerStore } from '../../stores/playerStore';
import {
  ADMIN_RADIO_TABS,
  adminRadioTabFromSearch,
  type AdminRadioTabId,
} from './adminRadioTabs';
import { AiDjPanel } from './AiDjPanel';
import { InternetRadioPresetsPanel } from './InternetRadioPresetsPanel';
import { RadioShowsPanel } from './RadioShowsPanel';
import { TahtiRadioPlaylistPanel } from './TahtiRadioPlaylistPanel';

export function AdminRadioView() {
  const { t } = useTranslation(['web', 'admin']);
  const play = usePlayerStore((state) => state.play);
  const currentId = usePlayerStore((state) => state.currentId);
  const playbackStatus = usePlayerStore((state) => state.status);
  const setPlaybackStatus = usePlayerStore((state) => state.setStatus);
  const {
    data,
    loading,
    error: loadError,
    retry,
  } = useSnapshotFetch<AdminRadioData | null>('admin-radio', async () =>
    apiResult(await fetchAdminRadio()),
  );
  const [rotation, setRotation] = useState<AdminRadioRotationItem[]>([]);
  const [station, setStation] = useState<Awaited<
    ReturnType<typeof fetchRadioStation>
  > | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const refreshAuxiliary = useCallback(() => {
    void Promise.all([fetchAdminRadioRotation(), fetchRadioStation()]).then(
      ([rotationResult, stationResult]) => {
        setRotation(rotationResult.data);
        setStation(stationResult);
      },
    );
  }, []);

  const reload = () => {
    void retry();
    refreshAuxiliary();
  };

  useEffect(() => {
    refreshAuxiliary();
  }, [refreshAuxiliary]);

  const stationPlayableId = 'radio:tahti-radio';
  const stationPlaying =
    currentId === stationPlayableId &&
    (playbackStatus === 'playing' || playbackStatus === 'loading');
  const togglePlayback = () => {
    if (!station?.playable) {
      return;
    }
    if (currentId === stationPlayableId) {
      setPlaybackStatus(stationPlaying ? 'paused' : 'playing');
      return;
    }
    play({ ...station.playable, id: stationPlayableId });
  };

  const navigate = useNavigate();
  const searchTab = useRouterState({
    select: (s) => {
      const raw = s.location.search;
      if (typeof raw === 'string') {
        return new URLSearchParams(raw).get('tab') ?? undefined;
      }
      if (raw && typeof raw === 'object' && 'tab' in raw) {
        const tab = (raw as { tab?: unknown }).tab;
        return typeof tab === 'string' ? tab : undefined;
      }
      return undefined;
    },
  });
  const activeTab = adminRadioTabFromSearch(searchTab);
  const selectedIndex = ADMIN_RADIO_TABS.indexOf(activeTab);

  const setTab = (tab: AdminRadioTabId) => {
    void navigate({
      to: '/admin/radio',
      search: tab === 'feature' ? {} : { tab },
      replace: true,
    });
  };

  return (
    <AdminGate>
      <div className="admin-page-layout px-1 py-2">
        <AdminPageLayout current="/admin/radio">
          <div className="flex max-w-4xl flex-col gap-6">
            <ViewShell
              title={t('admin:adminRadioView.radio')}
              subtitle={t('admin:adminPages.radioDescription')}
              classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
            >
              {msg && (
                <p className="text-foreground-secondary text-sm" role="status">
                  {msg}
                </p>
              )}

              {loading ? (
                <StudioPanel>
                  <PageLoading label={t('admin:loading.loadingRadio')} />
                </StudioPanel>
              ) : loadError && !data ? (
                <StudioPanel>
                  <PageError
                    title={t('admin:loadErrors.couldNotLoadTahtiRadio')}
                    description={loadError}
                    onRetry={() => {
                      retry();
                    }}
                  />
                </StudioPanel>
              ) : !data ? (
                <StudioPanel>
                  <PageLoading label={t('admin:loading.loadingRadio')} />
                </StudioPanel>
              ) : (
                <Tabs
                  listClassName="mb-4 flex-wrap overflow-x-auto"
                  selectedIndex={Math.max(0, selectedIndex)}
                  onChange={(index) => {
                    const next = ADMIN_RADIO_TABS[index];
                    if (next) {
                      setTab(next);
                    }
                  }}
                  items={[
                    {
                      id: 'feature',
                      label: t('admin:adminRadioViewMore.feature'),
                      icon: <RadioTowerIcon size={14} aria-hidden />,
                      content: (
                        <div className="flex flex-col gap-6">
                          <StudioPanel
                            title={
                              station?.data.hlsUrl && station.data.nowPlaying
                                ? t('admin:adminRadioViewStates.streamLive')
                                : t('admin:adminRadioViewStates.streamOffline')
                            }
                            description={
                              station?.data.hlsUrl && station.data.nowPlaying
                                ? t(
                                    'admin:adminRadioViewStates.tahtiRadioIsBroadcastingThe',
                                  )
                                : t(
                                    'admin:adminRadioViewStates.theTahtiRadioStreamIs',
                                  )
                            }
                            action={
                              station?.playable ? (
                                <Button
                                  size="sm"
                                  aria-label={
                                    stationPlaying
                                      ? t(
                                          'admin:adminRadioViewStates.pauseTahtiRadioStream',
                                        )
                                      : t(
                                          'admin:adminRadioViewStates.playTahtiRadioStream',
                                        )
                                  }
                                  onClick={togglePlayback}
                                >
                                  {stationPlaying ? (
                                    <PauseIcon
                                      size={15}
                                      aria-hidden
                                      className="mr-1.5"
                                    />
                                  ) : (
                                    <PlayIcon
                                      size={15}
                                      aria-hidden
                                      className="mr-1.5"
                                    />
                                  )}
                                  {stationPlaying
                                    ? t('admin:adminRadio.pause')
                                    : t('admin:adminRadio.listen')}
                                </Button>
                              ) : undefined
                            }
                          >
                            <div className="border-border bg-background flex items-center gap-3 rounded-lg border p-3">
                              <MediaArtwork
                                src={station?.data.nowPlaying?.artworkUrl}
                                alt=""
                                seed={
                                  station?.data.nowPlaying?.title ??
                                  'tahti-radio'
                                }
                                size="thumb"
                                className="size-10 shrink-0 rounded-md"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-foreground-secondary text-xs font-semibold tracking-wide uppercase">
                                  {station?.data.hlsUrl &&
                                  station.data.nowPlaying
                                    ? data.nowPlaying.live
                                      ? t('admin:adminRadio.liveGuestOnAir')
                                      : t('admin:adminRadio.rotationOnAir')
                                    : t('admin:adminRadio.playbackState')}
                                </p>
                                <p className="truncate font-semibold">
                                  {station?.data.nowPlaying?.title ??
                                    t('admin:adminRadio.noActiveTrack')}
                                </p>
                                {station?.data.nowPlaying ? (
                                  <p className="text-foreground-secondary truncate text-sm">
                                    {station.data.nowPlaying.artistName}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                            <p className="text-foreground-secondary mt-3 text-xs">
                              {t('admin:adminRadio.memberRelay')}{' '}
                              {data.nowPlaying.live &&
                              data.nowPlaying.artistName
                                ? t('admin:adminRadio.memberRelayLive', {
                                    name: data.nowPlaying.artistName,
                                    slug: data.nowPlaying.slug,
                                  })
                                : t('admin:adminRadio.memberRelayIdle')}
                            </p>
                          </StudioPanel>

                          <StudioPanel
                            title={t(
                              'admin:adminRadioViewLabels.currentRotationLength',
                              { length: rotation.length },
                            )}
                            description={t(
                              'admin:adminRadioView.dragTracksIntoTheExact',
                            )}
                            action={
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => setTab('playlist')}
                              >
                                <ListMusicIcon
                                  size={16}
                                  aria-hidden
                                  className="mr-1.5"
                                />
                                {t('admin:adminRadioViewMore.openPlaylist')}
                              </Button>
                            }
                          >
                            <p className="text-foreground-secondary text-sm">
                              {rotation.length === 0
                                ? t('admin:empties.adminRadioNoRotation')
                                : t(
                                    'admin:adminRadioViewMore.playlistSummaryTracks',
                                    { count: rotation.length },
                                  )}
                            </p>
                          </StudioPanel>

                          <StudioPanel
                            title={t(
                              'admin:adminRadioViewLabels.eligibleChannelsLength',
                              { length: data.eligible.length },
                            )}
                            description={t(
                              'admin:adminRadioView.optingAChannelOutOr',
                            )}
                          >
                            {data.eligible.length === 0 ? (
                              <PageEmpty
                                title={t(
                                  'admin:empties.adminRadioNoLiveMembers',
                                )}
                              />
                            ) : (
                              <ul className="divide-border divide-y">
                                {data.eligible.map((ch) => (
                                  <li
                                    key={ch.channelId}
                                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm first:pt-0 last:pb-0"
                                  >
                                    <div>
                                      <div className="font-medium">
                                        {ch.artistName}
                                      </div>
                                      <div className="text-foreground-secondary flex flex-wrap items-center gap-1 text-xs">
                                        <span>/c/{ch.slug} ·</span>
                                        {ch.lastFeaturedAt ? (
                                          <>
                                            <span>
                                              {t(
                                                'admin:adminRadioView.lastFeatured',
                                              )}
                                            </span>
                                            <ListingDate
                                              value={ch.lastFeaturedAt}
                                            />
                                          </>
                                        ) : (
                                          <span>
                                            {t(
                                              'admin:adminRadioView.neverFeatured',
                                            )}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                      <Button
                                        className="gap-1.5"
                                        size="sm"
                                        variant="secondary"
                                        onClick={() => {
                                          void radioMoveToFront(
                                            ch.channelId,
                                          ).then((r) => {
                                            if (!r.ok) {
                                              setMsg(r.error);
                                            } else {
                                              reload();
                                            }
                                          });
                                        }}
                                      >
                                        <ArrowLeftToLineIcon
                                          size={14}
                                          aria-hidden
                                        />
                                        {t('admin:adminRadioView.moveToFront')}
                                      </Button>
                                      <Button
                                        className="gap-1.5"
                                        size="sm"
                                        variant="text"
                                        onClick={() => {
                                          void radioOptOut(ch.channelId).then(
                                            (r) => {
                                              if (!r.ok) {
                                                setMsg(r.error);
                                              } else {
                                                reload();
                                              }
                                            },
                                          );
                                        }}
                                      >
                                        <XCircleIcon size={14} aria-hidden />
                                        {t('admin:adminRadioView.optOut')}
                                      </Button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </StudioPanel>

                          <StudioPanel
                            title={t('admin:adminRadioView.multicast')}
                            description={t(
                              'admin:adminRadioView.mirrorTahtiRadioToYoutube',
                            )}
                          >
                            <MulticastSection
                              scope="radio"
                              description={t(
                                'admin:adminRadioView.destinationsThatReceiveTheTahti',
                              )}
                            />
                          </StudioPanel>
                        </div>
                      ),
                    },
                    {
                      id: 'playlist',
                      label: t('admin:adminRadioViewMore.playlist'),
                      icon: <ListMusicIcon size={14} aria-hidden />,
                      content: <TahtiRadioPlaylistPanel />,
                    },
                    {
                      id: 'shows',
                      label: t('admin:radioShows.tab'),
                      icon: <CalendarClockIcon size={14} aria-hidden />,
                      content: <RadioShowsPanel />,
                    },
                    {
                      id: 'presets',
                      label: t('admin:adminRadioViewMore.stations'),
                      icon: <Settings2Icon size={14} aria-hidden />,
                      content: <InternetRadioPresetsPanel />,
                    },
                    {
                      id: 'opt-outs',
                      label: t('admin:adminRadioViewMore.optOuts'),
                      icon: <BanIcon size={14} aria-hidden />,
                      content:
                        data.optedOut.length === 0 ? (
                          <StudioPanel
                            title={t('admin:adminRadioView.optedOut')}
                          >
                            <PageEmpty
                              title={t('admin:empties.adminRadioNoOptOuts')}
                            />
                          </StudioPanel>
                        ) : (
                          <StudioPanel
                            title={t(
                              'admin:adminRadioViewLabels.optedOutLength',
                              {
                                length: data.optedOut.length,
                              },
                            )}
                          >
                            <ul className="divide-border divide-y">
                              {data.optedOut.map((ch) => (
                                <li
                                  key={ch.channelId}
                                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm first:pt-0 last:pb-0"
                                >
                                  <div className="flex items-center gap-2">
                                    <span>{ch.artistName}</span>
                                    <span className="text-foreground-secondary text-xs">
                                      /c/{ch.slug}
                                    </span>
                                    {ch.isLive && (
                                      <Badge variant="pill" color="green">
                                        {t('admin:adminRadioView.live')}
                                      </Badge>
                                    )}
                                  </div>
                                  <Button
                                    className="gap-1.5"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => {
                                      void radioRemoveOptOut(ch.channelId).then(
                                        (r) => {
                                          if (!r.ok) {
                                            setMsg(r.error);
                                          } else {
                                            reload();
                                          }
                                        },
                                      );
                                    }}
                                  >
                                    <CheckCircle2Icon size={14} aria-hidden />
                                    {t('admin:adminRadioView.reEnable')}
                                  </Button>
                                </li>
                              ))}
                            </ul>
                          </StudioPanel>
                        ),
                    },
                    {
                      id: 'history',
                      label: t('admin:adminRadioViewMore.history'),
                      icon: <HistoryIcon size={14} aria-hidden />,
                      content: (
                        <StudioPanel
                          title={t('admin:adminRadioView.featureHistory')}
                        >
                          {data.history.length === 0 ? (
                            <PageEmpty
                              title={t('admin:empties.adminRadioNoHistory')}
                            />
                          ) : (
                            <ul className="divide-border divide-y">
                              {data.history.map((item, i) => (
                                <li
                                  key={`${item.channelId}-${i}`}
                                  className="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0"
                                >
                                  <span>{item.artistName}</span>
                                  <ListingDate
                                    value={item.featuredAt}
                                    className="text-foreground-secondary text-xs"
                                  />
                                </li>
                              ))}
                            </ul>
                          )}
                        </StudioPanel>
                      ),
                    },
                    {
                      id: 'ai-dj',
                      label: t('aiDj.tab'),
                      icon: <BotIcon size={14} aria-hidden />,
                      content: <AiDjPanel />,
                    },
                  ]}
                />
              )}
            </ViewShell>
          </div>
        </AdminPageLayout>
      </div>
    </AdminGate>
  );
}
