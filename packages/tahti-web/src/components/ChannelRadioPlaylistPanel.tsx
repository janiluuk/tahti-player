import { ListMusicIcon, PlusIcon, RadioIcon } from 'lucide-react';
import { FC, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  Dialog,
  EditIconLink,
  FilterChips,
  Input,
  SaveButton,
  SectionTitle,
  Select,
  TabLabel,
  Tabs,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import {
  fetchLinkedFallbackCollection,
  unlinkFallbackCollection,
  type LinkedFallbackCollection,
} from '../api/channel-fallback-collection';
import {
  createStudioCollection,
  deleteStudioCollection,
  fetchEditorSource,
  fetchStudioCollection,
  fetchStudioCollections,
  fetchStudioReleases,
  fetchStudioSounds,
} from '../api/studio';
import {
  applyPlaylistToProgramme,
  fetchProgramme,
  patchProgramme,
  type ProgrammeItem,
  type ProgrammeView,
} from '../api/studio-extras';
import type { StudioCollection, StudioRelease } from '../api/studio-types';
import { toastWithUndo } from '../lib/undoToast';
import { studioT, webT } from '../lib/webT';
import { useAuthStore } from '../stores/authStore';
import { usePlayerStore } from '../stores/playerStore';
import { ChannelRotationEditor } from './ChannelRotationEditor';
import { PageError } from './PageStates';
import { ReleaseTracksToRotation } from './ReleaseTracksToRotation';

const isPlaylist = (collection: StudioCollection) =>
  !collection.style ||
  collection.style === 'PLAYLIST' ||
  collection.style === 'CUSTOM';

export const ChannelRadioPlaylistPanel: FC = () => {
  const { t } = useTranslation(['web', 'studio']);
  const [programme, setProgramme] = useState<ProgrammeView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [playlists, setPlaylists] = useState<StudioCollection[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [fallbackEnabled, setFallbackEnabled] = useState(false);
  const [fallbackMode, setFallbackMode] = useState<'shuffle' | 'ordered'>(
    'shuffle',
  );
  const [fallbackAutoEnroll, setFallbackAutoEnroll] = useState(false);
  const [announcementsEnabled, setAnnouncementsEnabled] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [libraryItems, setLibraryItems] = useState<ProgrammeItem[]>([]);
  const [releases, setReleases] = useState<StudioRelease[]>([]);
  const [pendingAdd, setPendingAdd] = useState<{
    label: string;
    items: ProgrammeItem[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'programme' | 'rotation'>(
    'programme',
  );
  const channelSlug = useAuthStore((state) => state.user?.channel?.slug);
  const [linked, setLinked] = useState<LinkedFallbackCollection | null>(null);
  const play = usePlayerStore((state) => state.play);
  const previewCurrentId = usePlayerStore((state) => state.currentId);
  const previewStatus = usePlayerStore((state) => state.status);
  const previewItemId = previewCurrentId?.startsWith('sound:')
    ? previewCurrentId.slice('sound:'.length)
    : null;
  const previewPlaying = previewStatus === 'playing';

  const applyProgramme = (next: ProgrammeView) => {
    setProgramme(next);
    setFallbackEnabled(next.fallbackEnabled);
    setFallbackMode(next.fallbackMode);
    setFallbackAutoEnroll(next.fallbackAutoEnroll);
    setAnnouncementsEnabled(next.announcementsEnabled);
  };

  const reload = () => {
    void Promise.all([
      fetchProgramme(),
      fetchStudioCollections(),
      fetchStudioSounds(),
      fetchStudioReleases(),
    ]).then(
      ([programmeResult, collectionResult, soundResult, releaseResult]) => {
        const reason =
          [programmeResult, collectionResult, soundResult, releaseResult]
            .map((result) =>
              result.meta.source === 'api' ? result.meta.reason : undefined,
            )
            .find(Boolean) ?? null;
        setLoadError(reason);
        if (reason) {
          return;
        }
        applyProgramme(programmeResult.data);
        setLibraryItems(
          soundResult.data
            // EMBED_ONLY items have no Tahti-hosted audio, so they can't
            // play unattended in the 24/7 fallback rotation — keep them
            // out of the rotation candidate pool entirely.
            .filter((item) => !item.embedProvider)
            .map((item) => ({
              id: item.id,
              title: item.title,
              status: item.status,
              contentType: item.contentType ?? null,
              durationSec: item.durationSec ?? null,
              isFallback: Boolean(item.isFallback),
              fallbackOrder: null,
            })),
        );
        setReleases(releaseResult.data.releases);
        const nextPlaylists = collectionResult.data.filter(isPlaylist);
        setPlaylists(nextPlaylists);
        setSelectedSlug((current) => current || nextPlaylists[0]?.slug || '');
      },
    );
  };

  useEffect(() => {
    reload();
  }, []);

  useEffect(() => {
    if (!channelSlug) {
      return;
    }
    let cancelled = false;
    void fetchLinkedFallbackCollection(channelSlug).then((next) => {
      if (!cancelled) {
        setLinked(next);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [channelSlug]);

  const unlink = async () => {
    if (!channelSlug) {
      return false;
    }
    const result = await unlinkFallbackCollection(channelSlug);
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    setLinked(null);
    return true;
  };

  const rotation = useMemo(
    () =>
      (programme?.items ?? [])
        .filter((item) => item.isFallback)
        .sort(
          (left, right) =>
            (left.fallbackOrder ?? 0) - (right.fallbackOrder ?? 0),
        ),
    [programme],
  );
  const availableItems = useMemo(
    () =>
      libraryItems.filter(
        (item) =>
          item.status === 'READY' &&
          !rotation.some((active) => active.id === item.id),
      ),
    [libraryItems, rotation],
  );

  const libraryGroups = useMemo(() => {
    const clips = libraryItems.filter(
      (item) => item.contentType?.toUpperCase() === 'CLIP',
    );
    const djSets = libraryItems.filter((item) =>
      item.contentType?.toUpperCase().includes('DJ'),
    );
    const tracks = libraryItems.filter(
      (item) =>
        item.contentType?.toUpperCase() !== 'CLIP' &&
        !djSets.some((djSet) => djSet.id === item.id),
    );
    const releaseGroups = releases.map((release) => ({
      id: `release-${release.id}`,
      label: t('studio:channelRadioPlaylistPanelLabels.releaseTitle', {
        title: release.title,
      }),
      items: (release.tracks ?? [])
        .map((track) => libraryItems.find((item) => item.id === track.soundId))
        .filter((item): item is ProgrammeItem => Boolean(item)),
    }));
    const playlistGroups = playlists.map((playlist) => ({
      id: `playlist-${playlist.slug}`,
      label: t('studio:channelRadioPlaylistPanelLabels.playlistName', {
        name: playlist.name,
      }),
      items: (playlist.items ?? [])
        .map((item) =>
          libraryItems.find((libraryItem) => libraryItem.id === item.soundId),
        )
        .filter((item): item is ProgrammeItem => Boolean(item)),
    }));
    return [
      {
        id: 'tracks',
        label: t('studio:channelRadioPlaylistPanel.tracks'),
        items: tracks,
      },
      {
        id: 'dj-sets',
        label: t('studio:channelRadioPlaylistPanel.djSets'),
        items: djSets,
      },
      {
        id: 'clips',
        label: t('studio:channelRadioPlaylistPanel.clips'),
        items: clips,
      },
      ...releaseGroups,
      ...playlistGroups,
    ].filter((group) => group.items.length > 0);
  }, [libraryItems, playlists, releases]);
  const selectedPlaylist = playlists.find(
    (playlist) => playlist.slug === selectedSlug,
  );
  const selectedPlaylistSoundIds = (selectedPlaylist?.items ?? [])
    .map((item) => item.soundId)
    .filter((id): id is string => Boolean(id));
  const selectedPlaylistActive =
    selectedPlaylistSoundIds.length > 0 &&
    selectedPlaylistSoundIds.length === rotation.length &&
    selectedPlaylistSoundIds.every((id, index) => rotation[index]?.id === id);
  const settingsDirty = Boolean(
    programme &&
    (fallbackEnabled !== programme.fallbackEnabled ||
      fallbackMode !== programme.fallbackMode ||
      fallbackAutoEnroll !== programme.fallbackAutoEnroll ||
      announcementsEnabled !== programme.announcementsEnabled),
  );

  const saveSettings = async () => {
    setBusy(true);
    const result = await patchProgramme({
      fallbackEnabled,
      fallbackMode,
      fallbackAutoEnroll,
      announcementsEnabled,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    applyProgramme(result.data);
    toast.success(t('toasts.radio247SettingsSaved'));
  };

  const applySelected = async () => {
    if (!selectedSlug) {
      return;
    }
    setBusy(true);
    const { data, meta } = await fetchStudioCollection(selectedSlug);
    if (meta.source === 'api' && meta.reason) {
      setBusy(false);
      toast.error(i18n.t('web:batch51.playlistRotationUnchanged'));
      return;
    }
    const soundIds = (data.items ?? [])
      .map((item) => item.soundId)
      .filter((id): id is string => Boolean(id));
    const result = await applyPlaylistToProgramme(soundIds, {
      enable: fallbackEnabled,
      mode: fallbackMode,
      autoEnroll: fallbackAutoEnroll,
      announcementsEnabled,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    applyProgramme(result.data);
    if (linked) {
      await unlink();
    }
    toast.success(
      t('toasts.radioPlaylistApplied', {
        name: data.name,
        count: soundIds.length,
      }),
    );
  };

  const saveRotation = async (
    nextRotation: ProgrammeItem[],
    nextMode: 'shuffle' | 'ordered' = fallbackMode,
  ) => {
    if (!programme) {
      return;
    }
    setBusy(true);
    const positions = new Map(
      nextRotation.map((item, index) => [item.id, index]),
    );
    const result = await patchProgramme({
      fallbackMode: nextMode,
      fallbackEnabled,
      fallbackAutoEnroll,
      announcementsEnabled,
      items: programme.items.map((item) => {
        const position = positions.get(item.id);
        return {
          soundId: item.id,
          isFallback: position !== undefined,
          ...(position !== undefined ? { fallbackOrder: position } : {}),
        };
      }),
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    applyProgramme(result.data);
    toast.success(t('toasts.radioRotationUpdated'));
  };

  const createInline = async () => {
    if (!newName.trim()) {
      return;
    }
    setBusy(true);
    const created = await createStudioCollection({
      name: newName.trim(),
      style: 'PLAYLIST',
      isPublic: true,
    });
    setBusy(false);
    if (!created.ok) {
      toast.error(created.error);
      return;
    }
    setCreating(false);
    setNewName('');
    setPlaylists((current) => [created.data, ...current]);
    setSelectedSlug(created.data.slug);
    toastWithUndo(
      webT()('strings50n.createdQuoted', { name: created.data.name }),
      {
        undo: () => deleteStudioCollection(created.data.slug),
        undoneMessage: webT()('strings50n.removedQuoted', {
          name: created.data.name,
        }),
        onUndone: () => {
          setPlaylists((current) =>
            current.filter((playlist) => playlist.slug !== created.data.slug),
          );
          setSelectedSlug((current) =>
            current === created.data.slug ? '' : current,
          );
        },
      },
    );
  };

  const playRotationItem = async (item: ProgrammeItem) => {
    const { data } = await fetchEditorSource(item.id);
    play({
      id: `sound:${item.id}`,
      kind: 'sound',
      title: item.title,
      artist: 'You',
      streamUrl: data.url,
      protocol: data.url.includes('.m3u8') ? 'hls' : 'https',
    });
  };

  const confirmAdd = async (mode: 'append' | 'overwrite') => {
    if (!pendingAdd) {
      return;
    }
    const uniqueItems = pendingAdd.items.filter(
      (item, index, items) =>
        items.findIndex((candidate) => candidate.id === item.id) === index,
    );
    const next =
      mode === 'overwrite'
        ? uniqueItems
        : [
            ...rotation,
            ...uniqueItems.filter(
              (item) => !rotation.some((active) => active.id === item.id),
            ),
          ];
    setPendingAdd(null);
    await saveRotation(next);
  };

  if (loadError && !programme) {
    return (
      <PageError
        title={t('loadErrors.couldNotLoadThe247')}
        description={loadError}
        onRetry={reload}
      />
    );
  }

  return (
    <section className="border-border bg-background-secondary/40 overflow-hidden rounded-xl border shadow-sm">
      <header className="border-border flex flex-wrap items-center justify-between gap-4 border-b px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-primary/15 text-primary-strong flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
            <RadioIcon size={20} aria-hidden />
          </span>
          <div className="min-w-0">
            <SectionTitle
              title={t('studio:radioPlaylist.automaticProgramme')}
              wrap
              className="font-display tracking-tight"
            />
            <p className="text-foreground-secondary text-xs">
              {t('studio:radioPlaylist.onePlaceForEverythingThat')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`font-mono text-xs font-semibold uppercase ${
              fallbackEnabled
                ? 'text-accent-green-strong'
                : 'text-foreground-secondary'
            }`}
          >
            {fallbackEnabled
              ? t('studio:channelRadioPlaylistPanelStates.on')
              : t('studio:channelRadioPlaylistPanelStates.off')}
          </span>
          <Toggle
            checked={fallbackEnabled}
            disabled={busy || !programme}
            onChange={setFallbackEnabled}
            aria-label="24/7 channel"
          />
        </div>
      </header>

      {linked ? (
        <div
          role="status"
          data-testid="linked-fallback-collection"
          className="border-border bg-accent-orange/10 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 text-sm sm:px-5"
        >
          <p className="min-w-0">
            {t('studio:radioPlaylist.linkedCollection', {
              name: linked.name,
              tracks: linked.trackCount,
            })}
          </p>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void unlink().then((ok) => {
                setBusy(false);
                if (ok) {
                  toast.success(
                    t('studio:radioPlaylist.linkedCollectionCleared'),
                  );
                }
              });
            }}
          >
            {t('studio:radioPlaylist.unlinkCollection')}
          </Button>
        </div>
      ) : null}

      <Tabs.Root
        selectedIndex={activeTab === 'rotation' ? 1 : 0}
        onChange={(index) =>
          setActiveTab(index === 1 ? 'rotation' : 'programme')
        }
      >
        <Tabs.List
          aria-label="24/7 programme sections"
          className="border-border flex-wrap border-b px-4 pt-3 sm:px-5"
        >
          <Tabs.Tab>
            <TabLabel icon={<RadioIcon size={14} />}>
              {t('studio:radioPlaylist.programme')}
            </TabLabel>
          </Tabs.Tab>
          <Tabs.Tab>
            <TabLabel
              icon={<ListMusicIcon size={14} />}
              count={rotation.length}
            >
              {t('studio:radioPlaylist.activeRotation')}
            </TabLabel>
          </Tabs.Tab>
        </Tabs.List>
      </Tabs.Root>

      {activeTab === 'programme' ? (
        <div className="grid gap-4 p-4 lg:grid-cols-2 lg:p-5">
          <div className="border-border bg-background flex flex-col gap-4 rounded-lg border p-4">
            <div>
              <h3 className="text-sm font-bold">
                {t('studio:radioPlaylist.playlistSource')}
              </h3>
              <p className="text-foreground-secondary mt-0.5 text-xs">
                {t('studio:radioPlaylist.chooseAPlaylistThenPublish')}
              </p>
            </div>

            <Select
              label={t('studio:radioPlaylist.playlist')}
              value={selectedSlug}
              onValueChange={setSelectedSlug}
              placeholder={
                playlists.length === 0
                  ? t('studio:channelRadioPlaylistPanelStates.noPlaylistsYet')
                  : t('studio:channelRadioPlaylistPanelStates.chooseAPlaylist')
              }
              options={playlists.map((playlist) => ({
                id: playlist.slug,
                label: studioT()('studio:radioPlaylist30j.option', {
                  name: playlist.name,
                  count: playlist.itemCount ?? playlist.items?.length ?? 0,
                }),
              }))}
            />

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={busy || !selectedSlug || selectedPlaylistActive}
                onClick={() => void applySelected()}
              >
                {t('studio:radioPlaylist.usePlaylist')}
              </Button>
              {selectedPlaylist ? (
                <EditIconLink
                  variant="text"
                  label={t('studio:radioPlaylist.editTracks')}
                  search={{ edit: true }}
                  to="/studio/collections/$slug"
                  params={{ slug: selectedPlaylist.slug }}
                />
              ) : null}
              <Tooltip
                content={t('studio:radioPlaylist.createPlaylist')}
                side="top"
              >
                <Button
                  size="icon-sm"
                  variant="text"
                  onClick={() => setCreating((current) => !current)}
                  aria-label={t('studio:radioPlaylist.createPlaylist')}
                  aria-pressed={creating}
                >
                  <PlusIcon size={16} aria-hidden />
                </Button>
              </Tooltip>
            </div>

            {creating ? (
              <form
                className="border-border bg-background-secondary flex flex-col gap-2 rounded-lg border p-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void createInline();
                }}
              >
                <Input
                  label={t('studio:radioPlaylist.playlistName')}
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  autoFocus
                />
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    disabled={busy || !newName.trim()}
                    type="submit"
                  >
                    {t('studio:radioPlaylist.create')}
                  </Button>
                </div>
              </form>
            ) : null}
          </div>

          <div className="border-border bg-background flex flex-col gap-4 rounded-lg border p-4">
            <div>
              <h3 className="text-sm font-bold">
                {t('studio:radioPlaylist.offlineProgrammeSettings')}
              </h3>
              <p className="text-foreground-secondary mt-0.5 text-xs">
                {t('studio:radioPlaylist.keepTheRotationPredictableOr')}
              </p>
            </div>

            <FilterChips
              items={[
                {
                  id: 'shuffle',
                  label: t('studio:channelRadioPlaylistPanel.shuffle'),
                },
                {
                  id: 'ordered',
                  label: t('studio:channelRadioPlaylistPanel.inOrder'),
                },
              ]}
              selected={fallbackMode}
              onChange={(id) => setFallbackMode(id as 'shuffle' | 'ordered')}
              aria-label={t('studio:radioPlaylist.rotationMode')}
            />

            <Toggle
              label={t('studio:radioPlaylist.autoAddUploads')}
              description={t('studio:radioPlaylist.addNewReadyUploadsTo')}
              showLabel
              labelPosition="start"
              checked={fallbackAutoEnroll}
              disabled={busy || !programme}
              onChange={setFallbackAutoEnroll}
            />

            <div className="flex flex-wrap items-center gap-3">
              <Toggle
                label={t('studio:radioPlaylist.playClipsBetweenPrograms')}
                description={t(
                  'studio:radioPlaylist.includeActiveClipsFromThe',
                )}
                showLabel
                labelPosition="start"
                labelClassName="min-w-0 flex-1"
                className="min-w-0 basis-full sm:flex-1 sm:basis-auto"
                checked={announcementsEnabled}
                disabled={busy || !programme}
                onChange={setAnnouncementsEnabled}
              />
              <ButtonLink
                to="/studio/channel/clips"
                size="sm"
                variant="secondary"
                disabled={busy || !programme || !announcementsEnabled}
              >
                {t('studio:radioPlaylist.manageClips')}
              </ButtonLink>
            </div>

            <div className="flex justify-end">
              <SaveButton
                disabled={!programme || !settingsDirty}
                saving={busy}
                label={t('studio:radioPlaylist.saveSettings')}
                onClick={() => void saveSettings()}
              />
            </div>
          </div>
        </div>
      ) : null}

      {activeTab === 'rotation' ? (
        <ChannelRotationEditor
          items={rotation}
          availableItems={availableItems}
          busy={busy}
          currentItemId={previewItemId}
          isPlaying={previewPlaying}
          onAdd={(item) => void saveRotation([...rotation, item])}
          onReorder={(next) => void saveRotation(next, 'ordered')}
          onRemove={(item) =>
            void saveRotation(
              rotation.filter((candidate) => candidate.id !== item.id),
            )
          }
          onPlay={(item) => void playRotationItem(item)}
          libraryGroups={libraryGroups}
          onAddGroup={(group) => setPendingAdd(group)}
        />
      ) : null}
      {activeTab === 'rotation' ? (
        <ReleaseTracksToRotation
          releases={releases}
          disabled={busy}
          onAdded={(next) => {
            applyProgramme(next);
            reload();
          }}
        />
      ) : null}

      <Dialog.Root
        isOpen={Boolean(pendingAdd)}
        onClose={() => setPendingAdd(null)}
        className="max-w-md"
      >
        <Dialog.Title>
          {t('studio:radioPlaylist.addTracksToActiveRotation')}
        </Dialog.Title>
        <Dialog.Description>
          {pendingAdd
            ? studioT()('studio:radioPlaylist30j.contains', {
                name: pendingAdd.label,
                count: pendingAdd.items.length,
              })
            : ''}
        </Dialog.Description>
        <div className="border-border bg-background-secondary/40 rounded-lg border p-3 text-sm">
          <p>{t('studio:radioPlaylist.appendKeepsTheCurrentRotation')}</p>
          <p className="mt-2">
            {t('studio:radioPlaylist.overwriteReplacesTheActiveRotation')}
          </p>
        </div>
        <Dialog.Actions>
          <Button variant="secondary" onClick={() => setPendingAdd(null)}>
            {t('studio:radioPlaylist.cancel')}
          </Button>
          <Button variant="secondary" onClick={() => void confirmAdd('append')}>
            {t('studio:radioPlaylist.appendTracks')}
          </Button>
          <Button intent="danger" onClick={() => void confirmAdd('overwrite')}>
            {t('studio:radioPlaylist.overwriteRotation')}
          </Button>
        </Dialog.Actions>
      </Dialog.Root>
    </section>
  );
};
