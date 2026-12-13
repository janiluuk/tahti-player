import {
  CheckIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  PowerIcon,
  RadioTowerIcon,
  SparklesIcon,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, FilterBar, Tooltip } from '@tahti-player/ui';

import {
  addToSelectsRotation,
  fetchAdminSelects,
  removeFromSelectsRotation,
  reorderSelectsRotation,
  searchAdminSelectsBrowse,
  startSelectsStream,
  stopSelectsStream,
  type AdminSelectsBrowseItem,
  type AdminSelectsItem,
  type AdminSelectsStream,
} from '../../../../api/admin';
import { ConfirmDialog } from '../../../../components/ConfirmDialog';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';
import { TahtiRotationPlaylistEditor } from '../../../../components/TahtiRotationPlaylistEditor';
import { usePolling } from '../../../../hooks/usePolling';
import { adminT } from '../../../../lib/webT';
import { usePlayerStore } from '../../../../stores/playerStore';
import { SelectsGenerateDialog } from './SelectsGenerateDialog';

function fmtDuration(sec: number | null): string {
  if (!sec) {
    return '—';
  }
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Tahti Selects tab — ported as-is from the standalone admin route (see
 * AdminModerationView). Always-on curated rotation, editorial review. */
export function SelectsTab() {
  const { t } = useTranslation(['web', 'admin']);
  const play = usePlayerStore((s) => s.play);
  const playFromList = usePlayerStore((s) => s.playFromList);
  const currentId = usePlayerStore((state) => state.currentId);
  const playbackStatus = usePlayerStore((state) => state.status);
  const setPlaybackStatus = usePlayerStore((state) => state.setStatus);
  const [items, setItems] = useState<AdminSelectsItem[]>([]);
  const [stream, setStream] = useState<AdminSelectsStream>({
    state: 'OFFLINE',
    hlsUrl: null,
    nowPlaying: null,
  });
  const [loading, setLoading] = useState(true);
  const [streamBusy, setStreamBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [browse, setBrowse] = useState<AdminSelectsBrowseItem[]>([]);
  const [browseError, setBrowseError] = useState<string | null>(null);
  const [browseAttempt, setBrowseAttempt] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<AdminSelectsItem | null>(
    null,
  );
  const recoveryAttempted = useRef(false);
  const selectsPlayableId = 'live:tahti-selects';
  const isStreamPlaying =
    currentId === selectsPlayableId &&
    (playbackStatus === 'playing' || playbackStatus === 'loading');

  const reload = useCallback(() => {
    void fetchAdminSelects().then((res) => {
      setItems(res.data.items);
      setStream(res.data.stream);
      setLoading(false);
    });
  }, []);

  useEffect(reload, [reload]);
  usePolling(reload, 4000);

  useEffect(() => {
    if (
      loading ||
      stream.state !== 'OFFLINE' ||
      items.length === 0 ||
      recoveryAttempted.current
    ) {
      return;
    }
    recoveryAttempted.current = true;
    setStreamBusy(true);
    setStream((current) => ({ ...current, state: 'STARTING' }));
    void startSelectsStream().then((result) => {
      setStreamBusy(false);
      if (!result.ok) {
        setMsg(result.error);
        setStream((current) => ({ ...current, state: 'OFFLINE' }));
        return;
      }
      reload();
    });
  }, [items.length, loading, reload, stream.state]);

  useEffect(() => {
    if (!pickerOpen) {
      setBrowse([]);
      setBrowseError(null);
      return;
    }
    let cancelled = false;
    const handle = setTimeout(() => {
      void searchAdminSelectsBrowse(query).then((res) => {
        if (cancelled) {
          return;
        }
        setBrowse(res.data);
        setBrowseError(
          res.meta.source === 'api' ? (res.meta.reason ?? null) : null,
        );
      });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [pickerOpen, query, browseAttempt]);

  const inRotationIds = new Set(items.map((i) => i.soundId));

  const toggleStreamPlayback = () => {
    if (!stream.hlsUrl) {
      return;
    }
    if (currentId === selectsPlayableId) {
      setPlaybackStatus(isStreamPlaying ? 'paused' : 'playing');
      return;
    }
    play({
      id: selectsPlayableId,
      kind: 'radio',
      title: stream.nowPlaying?.title ?? 'Tahti Selects',
      artist: stream.nowPlaying?.artistName ?? 'Tahti Selects',
      coverUrl: stream.nowPlaying?.artworkUrl ?? undefined,
      streamUrl: stream.hlsUrl,
      protocol: stream.hlsUrl.includes('.m3u8') ? 'hls' : 'https',
      channelSlug: 'tahti-selects',
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-foreground-secondary text-sm">
          {t('admin:selectsTab.alwaysOnCuratedRotationLoops')}
        </p>
        <Button
          size="sm"
          variant={stream.state === 'LIVE' ? 'secondary' : 'default'}
          disabled={streamBusy}
          onClick={() => {
            const action =
              stream.state === 'LIVE' ? stopSelectsStream : startSelectsStream;
            setStreamBusy(true);
            setStream((current) => ({
              ...current,
              state: current.state === 'LIVE' ? current.state : 'STARTING',
            }));
            void action().then((r) => {
              setStreamBusy(false);
              if (!r.ok) {
                setMsg(r.error);
              } else {
                if (stream.state === 'LIVE') {
                  setStream({
                    state: 'OFFLINE',
                    hlsUrl: null,
                    nowPlaying: null,
                  });
                } else {
                  reload();
                }
              }
            });
          }}
        >
          <PowerIcon size={16} aria-hidden className="mr-1.5" />
          {streamBusy
            ? t('admin:selectsTabBatch31.starting')
            : stream.state === 'LIVE'
              ? t('admin:selectsTabStates.stopStream')
              : t('admin:selectsTabStates.bringStreamOnline')}
        </Button>
      </div>

      {msg && (
        <p className="text-foreground-secondary text-sm" role="status">
          {msg}
        </p>
      )}

      <StudioPanel
        title={
          stream.state === 'LIVE'
            ? t('admin:selectsTabBatch31.streamLive')
            : stream.state === 'STARTING'
              ? t('admin:selectsTabStates.streamStarting')
              : t('admin:selectsTabStates.streamOffline')
        }
        description={
          stream.state === 'LIVE'
            ? t('admin:selectsTabBatch31.broadcasting')
            : stream.state === 'STARTING'
              ? t('admin:selectsTabStates.theRotationServiceIsBeing')
              : t('admin:selectsTabStates.theStreamIsUnavailableRecovery')
        }
        action={
          stream.state === 'LIVE' && stream.hlsUrl ? (
            <Button
              size="sm"
              aria-label={
                isStreamPlaying
                  ? t('admin:selectsTabStates.pauseTahtiSelectsStream')
                  : t('admin:selectsTabStates.playTahtiSelectsStream')
              }
              onClick={toggleStreamPlayback}
            >
              {isStreamPlaying ? (
                <PauseIcon size={16} aria-hidden className="mr-1.5" />
              ) : (
                <PlayIcon size={16} aria-hidden className="mr-1.5" />
              )}
              {isStreamPlaying
                ? t('admin:selectsTabStates.pause')
                : t('admin:selectsTabStates.listen')}
            </Button>
          ) : undefined
        }
      >
        <div className="border-border bg-background flex items-center gap-3 rounded-lg border p-3">
          <div
            className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
              stream.state === 'LIVE'
                ? 'bg-accent-green/20 text-accent-green-strong'
                : stream.state === 'STARTING'
                  ? 'bg-accent-yellow/20 text-accent-yellow-strong'
                  : 'bg-background-secondary text-foreground-secondary'
            }`}
          >
            <RadioTowerIcon size={20} aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-foreground-secondary text-xs font-semibold tracking-wide uppercase">
              {stream.state === 'LIVE'
                ? t('admin:selectsTabStates.nowPlaying')
                : t('admin:selectsTabStates.playbackState')}
            </p>
            <p className="truncate font-semibold">
              {stream.nowPlaying?.title ??
                (stream.state === 'STARTING'
                  ? t('admin:selectsTabStates.connectingRotation')
                  : t('admin:selectsTabStates.noActiveTrack'))}
            </p>
            {stream.nowPlaying ? (
              <p className="text-foreground-secondary truncate text-sm">
                {stream.nowPlaying.artistName}
              </p>
            ) : null}
          </div>
        </div>
      </StudioPanel>

      <StudioPanel
        title={t('admin:selectsTabLabels.currentRotationLength', {
          length: items.length,
        })}
        action={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setGenerateOpen(true)}
            >
              <SparklesIcon size={14} aria-hidden className="mr-1.5" />
              {t('admin:selectsTab.fillFromTopList')}
            </Button>
            <Tooltip
              content={t('admin:selectsTab.addContentToRotation')}
              side="top"
            >
              <Button
                size="icon-sm"
                aria-label={t('admin:selectsTab.addContentToRotation')}
                onClick={() => setPickerOpen(true)}
              >
                <PlusIcon size={16} aria-hidden />
              </Button>
            </Tooltip>
          </div>
        }
      >
        {loading ? (
          <PageLoading label={t('admin:loading.loadingSelectsRotation')} />
        ) : items.length === 0 ? (
          <PageEmpty
            title={t('admin:empties.nothingInRotationYetUseThe')}
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPickerOpen(true)}
              >
                <PlusIcon size={16} aria-hidden />
                {t('admin:emptyActions.addContent')}
              </Button>
            }
          />
        ) : (
          <TahtiRotationPlaylistEditor
            items={items}
            busy={busy}
            onPreview={(item) => {
              if (!item.audioUrl) {
                return;
              }
              const playableItems = items
                .filter((entry) => Boolean(entry.audioUrl))
                .map((entry) => ({
                  id: `sound:${entry.soundId}`,
                  kind: 'sound' as const,
                  title: entry.title,
                  artist: entry.artistName,
                  streamUrl: entry.audioUrl!,
                  protocol: entry.audioUrl!.includes('.m3u8')
                    ? ('hls' as const)
                    : ('https' as const),
                  channelSlug: entry.channelSlug,
                }));
              const startIndex = playableItems.findIndex(
                (entry) => entry.id === `sound:${item.soundId}`,
              );
              if (startIndex >= 0) {
                playFromList(playableItems, startIndex);
              } else {
                play({
                  id: `sound:${item.soundId}`,
                  kind: 'sound',
                  title: item.title,
                  artist: item.artistName,
                  streamUrl: item.audioUrl,
                  protocol: item.audioUrl.includes('.m3u8') ? 'hls' : 'https',
                  channelSlug: item.channelSlug,
                });
              }
            }}
            onReorder={(next) => {
              const previous = items;
              setItems(next);
              setBusy(true);
              void reorderSelectsRotation(next.map((item) => item.id)).then(
                (result) => {
                  setBusy(false);
                  if (!result.ok) {
                    setItems(previous);
                    setMsg(result.error);
                  }
                },
              );
            }}
            onRemove={(item) => setPendingRemove(item)}
          />
        )}
      </StudioPanel>

      <ConfirmDialog
        isOpen={pendingRemove !== null}
        onCancel={() => setPendingRemove(null)}
        title={t('admin:selectsTab.removeTrackTitle')}
        description={
          pendingRemove
            ? t('admin:selectsTab.removeTrackDescription', {
                title: pendingRemove.title,
              })
            : ''
        }
        confirmLabel={t('admin:selectsTab.removeTrackConfirm')}
        destructive
        onConfirm={() => {
          const item = pendingRemove;
          setPendingRemove(null);
          if (!item) {
            return;
          }
          setBusy(true);
          void removeFromSelectsRotation(item.id).then((result) => {
            setBusy(false);
            if (!result.ok) {
              setMsg(result.error);
            } else {
              reload();
            }
          });
        }}
      />

      <SelectsGenerateDialog
        isOpen={generateOpen}
        rotationSize={items.length}
        onClose={() => setGenerateOpen(false)}
        onGenerated={(message) => {
          setGenerateOpen(false);
          setMsg(message);
          reload();
        }}
      />
      <Dialog.Root
        isOpen={pickerOpen}
        onClose={() => {
          if (!adding) {
            setPickerOpen(false);
            setSelectedIds(new Set());
          }
        }}
        className="max-w-4xl"
      >
        <Dialog.Title>
          {t('admin:selectsTab.addContentToTahtiSelects')}
        </Dialog.Title>
        <Dialog.Description>
          {t('admin:selectsTab.browsePublicReadyArchiveContent')}
        </Dialog.Description>
        <div className="grid min-h-96 gap-4 md:grid-cols-[12rem_minmax(0,1fr)]">
          <nav
            aria-label={t('admin:selectsTab.contentTypes')}
            className="border-border flex gap-1 overflow-x-auto border-b pb-2 md:flex-col md:overflow-visible md:border-r md:border-b-0 md:pr-3"
          >
            <Button
              variant="tertiary"
              className="justify-start"
              aria-current="page"
            >
              <RadioTowerIcon size={15} aria-hidden className="mr-2" />
              {t('admin:selectsTab.tracks')}
            </Button>
            {(
              [
                'admin:selectsTabBatch31.typeReleases',
                'admin:selectsTabBatch31.typeCollections',
                'admin:selectsTabBatch31.typePlaylists',
              ] as const
            ).map((type) => (
              <Tooltip
                key={type}
                content={t('admin:selectsTab.thisContentTypeIsNot')}
                side="right"
                wrapperClassName="flex"
                multiline
              >
                <Button
                  aria-description={t('admin:selectsTab.thisContentTypeIsNot')}
                  variant="text"
                  className="justify-start opacity-50"
                  disabled
                >
                  {t(type)}
                </Button>
              </Tooltip>
            ))}
          </nav>
          <div className="flex min-w-0 flex-col gap-3">
            <FilterBar
              searchValue={query}
              onSearchChange={setQuery}
              searchLabel={t('admin:selectsTab.searchContent')}
              searchPlaceholder={t('admin:selectsTab.searchTitleOrArtist')}
            />
            <div className="border-border min-h-0 overflow-auto rounded-md border">
              {browseError ? (
                <PageError
                  title={t('admin:loadErrors.couldnTLoadArchiveTracks')}
                  description={browseError}
                  onRetry={() => setBrowseAttempt((n) => n + 1)}
                />
              ) : browse.length === 0 ? (
                <PageEmpty
                  title={
                    query.trim()
                      ? t('admin:selectsTabBatch31.noMatch', { query })
                      : t('admin:selectsTabBatch31.noEligible')
                  }
                />
              ) : (
                <ul
                  aria-label={t('admin:selectsTab.availableTracks')}
                  className="divide-border divide-y"
                >
                  {browse.map((item, index) => {
                    const already = inRotationIds.has(item.id);
                    const selected = selectedIds.has(item.id);
                    return (
                      <li
                        key={item.id}
                        className={`flex items-center gap-3 px-3 py-2.5 text-sm ${index % 2 === 1 ? 'bg-background-secondary/40' : 'bg-background'}`}
                      >
                        <Button
                          variant="plain"
                          size="flexible"
                          type="button"
                          disabled={already}
                          aria-label={
                            selected
                              ? t('admin:selectsTabStates.deselectItem', {
                                  title: item.title,
                                })
                              : t('admin:selectsTabStates.selectItem', {
                                  title: item.title,
                                })
                          }
                          aria-pressed={selected}
                          onClick={() => {
                            setSelectedIds((current) => {
                              const next = new Set(current);
                              if (next.has(item.id)) {
                                next.delete(item.id);
                              } else {
                                next.add(item.id);
                              }
                              return next;
                            });
                          }}
                          className={`border-border flex size-5 shrink-0 items-center justify-center rounded border whitespace-normal active:scale-100 ${selected ? 'bg-primary text-primary-foreground' : 'bg-background'} disabled:opacity-40`}
                        >
                          {selected && <CheckIcon size={13} aria-hidden />}
                        </Button>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">
                            {item.title}
                          </div>
                          <div className="text-foreground-secondary truncate text-xs">
                            {item.artistName} · {fmtDuration(item.durationSec)}{' '}
                            · {item.license}
                          </div>
                        </div>
                        {item.audioUrl ? (
                          <Tooltip
                            content={t('admin:selectsTabLabels.previewTitle', {
                              title: item.title,
                            })}
                            side="top"
                          >
                            <Button
                              size="icon-sm"
                              variant="text"
                              aria-label={t(
                                'admin:selectsTabLabels.previewTitle',
                                {
                                  title: item.title,
                                },
                              )}
                              onClick={() =>
                                play({
                                  id: `sound:${item.id}`,
                                  kind: 'sound',
                                  title: item.title,
                                  artist: item.artistName,
                                  streamUrl: item.audioUrl!,
                                  protocol: 'https',
                                  channelSlug: item.channelSlug,
                                })
                              }
                            >
                              <PlayIcon size={16} aria-hidden />
                            </Button>
                          </Tooltip>
                        ) : null}
                        <span className="text-foreground-secondary w-20 text-right text-xs">
                          {already
                            ? t('admin:selectsTabLeftovers.inRotation')
                            : selected
                              ? t('admin:selectsTabLeftovers.selected')
                              : ''}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
        <Dialog.Actions>
          <Button
            variant="secondary"
            disabled={adding}
            onClick={() => setPickerOpen(false)}
          >
            {t('admin:selectsTab.cancel')}
          </Button>
          <Button
            disabled={selectedIds.size === 0 || adding}
            onClick={() => {
              const selected = browse.filter((item) =>
                selectedIds.has(item.id),
              );
              setAdding(true);
              void Promise.all(
                selected.map((item) => addToSelectsRotation(item)),
              ).then((results) => {
                const failed = results.find((result) => !result.ok);
                setAdding(false);
                if (failed && !failed.ok) {
                  setMsg(failed.error);
                  return;
                }
                setPickerOpen(false);
                setSelectedIds(new Set());
                void reload();
              });
            }}
          >
            {adding
              ? t('admin:selectsTabBatch31.adding')
              : adminT()('admin:a11yNamed.addNToRotation', {
                  n: selectedIds.size || '',
                })}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>
    </div>
  );
}
