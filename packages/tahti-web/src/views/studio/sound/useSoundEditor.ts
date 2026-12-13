import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';

import {
  fetchEditorDraft,
  fetchEditorSource,
  fetchStudioSound,
  patchStudioSound,
  renderEditorDraft,
} from '../../../api/studio';
import {
  createDefaultEditList,
  type EditList,
  type StudioSound,
} from '../../../api/studio-types';
import {
  visibilityFromIsPublic,
  type TrackVisibility,
} from '../../../components/AudienceVisibilitySection';
import { selectableContentTypes } from '../../../content/contentTypes';
import { usePolling } from '../../../hooks/usePolling';
import { autoTrimCuts } from '../../../lib/autoTrimCuts';
import { playableFromStudioHearthis } from '../../../lib/embedPlayback';
import { capitalizeGenre } from '../../../lib/genres';
import { isPinned } from '../../../lib/pinnedTracks';
import {
  releaseDateFromReleasedAt,
  releasedAtFromReleaseDate,
} from '../../../lib/releasedAt';
import {
  applyAuditFixes,
  type TrackAuditFix,
  type TrackAuditMetrics,
} from '../../../lib/trackAudit';
import { useMasteringFeatureStore } from '../../../plugins/mastering/store';
import { useAuthStore } from '../../../stores/authStore';
import { usePlayerStore } from '../../../stores/playerStore';

/** Loading, editing, playback and quick-render actions for one sound. */
export function useSoundEditor(id: string) {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as {
    tab?: 'details' | 'playlists' | 'insights';
    audit?: true;
  };
  const user = useAuthStore((state) => state.user);
  const masteringEnabled = useMasteringFeatureStore((state) => state.enabled);
  const currentId = usePlayerStore((state) => state.currentId);
  const playerStatus = usePlayerStore((state) => state.status);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const playerDuration = usePlayerStore((state) => state.duration);
  const play = usePlayerStore((state) => state.play);
  const setPlayerStatus = usePlayerStore((state) => state.setStatus);
  const seekTo = usePlayerStore((state) => state.seekTo);
  const [item, setItem] = useState<StudioSound | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('');
  const [subGenres, setSubGenres] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [contentType, setContentType] = useState('TRACK');
  const [visibility, setVisibility] = useState<TrackVisibility>('PUBLIC');
  const [releaseDate, setReleaseDate] = useState('');
  const [downloadsEnabled, setDownloadsEnabled] = useState<boolean | undefined>(
    undefined,
  );
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const tab = search.tab ?? 'details';
  const setTab = (next: 'details' | 'playlists' | 'insights') => {
    void navigate({
      to: '/studio/sounds/$id',
      params: { id },
      search: (prev: { edit?: boolean; uploaded?: boolean }) => ({
        ...(prev.edit ? { edit: true as const } : {}),
        ...(prev.uploaded ? { uploaded: true as const } : {}),
        ...(next === 'details' ? {} : { tab: next }),
      }),
    });
  };
  const [saving, setSaving] = useState(false);
  const [pinBusy, setPinBusy] = useState(false);
  const [rotationBusy, setRotationBusy] = useState(false);
  const [playBusy, setPlayBusy] = useState(false);

  const [editList, setEditList] = useState<EditList | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [quickBusy, setQuickBusy] = useState<
    'normalize' | 'trim' | 'audit' | null
  >(null);
  const [auditOpen, setAuditOpenState] = useState(search.audit === true);
  const [quickMsg, setQuickMsg] = useState<string | null>(null);
  const [revisionTick, setRevisionTick] = useState(0);

  useEffect(() => {
    void fetchStudioSound(id).then((res) => {
      setItem(res.data);
      setTitle(res.data.title);
      setDescription(res.data.description ?? '');
      setGenre(res.data.genre ? capitalizeGenre(res.data.genre) : '');
      setSubGenres(res.data.subGenres ?? []);
      setTags(res.data.tags ?? []);
      setContentType(res.data.contentType ?? 'TRACK');
      setVisibility(visibilityFromIsPublic(res.data.isPublic));
      setReleaseDate(releaseDateFromReleasedAt(res.data.releasedAt));
      setDownloadsEnabled(res.data.downloadsEnabled);
      setCommentsEnabled(res.data.commentsEnabled ?? true);
    });
    void fetchEditorDraft(id).then((res) => {
      setEditList(res.data.editList);
      const level = res.data.editorPeaks?.levels?.[0];
      setPeaks(level && level.length > 0 ? level : []);
    });
  }, [id]);

  useEffect(() => {
    if (contentType === 'CLIP' && tab === 'playlists') {
      setTab('details');
    }
  }, [contentType, tab]);

  const status = item?.status;
  // Landing here straight from Upload (see StudioUploadView), or a refresh /
  // bookmark of this URL, both need this page to make sense before the file
  // has finished transcoding — poll until it leaves PENDING/PROCESSING
  // rather than silently showing a half-broken "ready" editor.
  usePolling(
    () => {
      void fetchStudioSound(id).then((res) => setItem(res.data));
    },
    4000,
    Boolean(status && status !== 'READY' && status !== 'ERROR'),
  );

  /** Runs a `patchStudioSound` and reports the outcome through a toast. */
  const patchAndReport = async (
    patch: Parameters<typeof patchStudioSound>[1],
    success: string,
    onOk?: () => void,
  ): Promise<boolean> => {
    try {
      const result = await patchStudioSound(id, patch);
      if (!result.ok) {
        toast.error(result.error);
        return false;
      }
      setItem(result.data);
      onOk?.();
      toast.success(success);
      return true;
    } catch {
      toast.error(i18n.t('studio:toasts.couldNotUpdateTrack'));
      return false;
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await patchAndReport(
        {
          title,
          description,
          ...(isAudioClip
            ? { genre: null, subGenres: [], tags }
            : {
                genre: genre || null,
                subGenres,
                tags,
              }),
          contentType,
          isPublic: visibility === 'PUBLIC',
          ...(isAudioClip ? {} : releasedAtFromReleaseDate(releaseDate)),
          ...(downloadsEnabled !== undefined ? { downloadsEnabled } : {}),
          commentsEnabled,
        },
        'Saved.',
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePin = async () => {
    if (!item) {
      return;
    }
    const next = !isPinned(item);
    setPinBusy(true);
    try {
      await patchAndReport(
        { pinned: next },
        next
          ? t('studio:useSoundEditorStates.pinnedToYourPublicPage')
          : t('studio:useSoundEditorStates.unpinned'),
      );
    } finally {
      setPinBusy(false);
    }
  };

  const toggleRotation = async () => {
    if (!item) {
      return;
    }
    const next = !item.isFallback;
    setRotationBusy(true);
    try {
      await patchAndReport(
        { isFallback: next },
        next
          ? t('studio:useSoundEditorStates.addedToYour247')
          : t('studio:useSoundEditorStates.removedFromRotation'),
      );
    } finally {
      setRotationBusy(false);
    }
  };

  const moveToStash = async () => {
    setSaving(true);
    try {
      await patchAndReport(
        { isPublic: false },
        t('studio:studioStringsBatch37.movedToPrivateStash'),
        () => setVisibility('PRIVATE'),
      );
    } finally {
      setSaving(false);
    }
  };

  const startPlayback = async (startAt?: number) => {
    if (!item) {
      return;
    }
    const playableId = `sound:${id}`;
    if (currentId === playableId) {
      if (startAt !== undefined) {
        seekTo(startAt);
      }
      setPlayerStatus('playing');
      return;
    }
    const hearthis = playableFromStudioHearthis(item);
    if (hearthis) {
      play(hearthis);
      if (startAt !== undefined) {
        seekTo(startAt);
      }
      return;
    }
    setPlayBusy(true);
    try {
      const { data } = await fetchEditorSource(id);
      play({
        id: playableId,
        kind: 'sound',
        title: item.title,
        artist: item.artistName || user?.displayName || 'You',
        coverUrl: item.bannerUrl ?? undefined,
        streamUrl: data.url,
        protocol: data.url.includes('.m3u8') ? 'hls' : 'https',
      });
      if (startAt !== undefined) {
        seekTo(startAt);
      }
    } catch {
      toast.error(i18n.t('studio:toasts.couldNotLoadAudio'));
    } finally {
      setPlayBusy(false);
    }
  };

  const runQuickRender = async (
    kind: 'normalize' | 'trim' | 'audit',
    next: EditList,
    label: string,
  ): Promise<boolean> => {
    setQuickBusy(kind);
    setQuickMsg(null);
    const result = await renderEditorDraft(id, next, label);
    setQuickBusy(null);
    if (!result.ok) {
      setQuickMsg(result.error);
      return false;
    }
    setEditList(next);
    setQuickMsg(i18n.t('studio:toasts.quickRenderQueued'));
    setRevisionTick((tick) => tick + 1);
    return true;
  };

  const setAuditOpen = (open: boolean) => {
    setAuditOpenState(open);
    if (!open && search.audit) {
      void navigate({
        to: '.',
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          audit: undefined,
        }),
        replace: true,
      });
    }
  };

  const loadAuditSource = useCallback(
    async () => (await fetchEditorSource(id)).data.url,
    [id],
  );

  const onApplyAudit = async (
    fixes: ReadonlySet<TrackAuditFix>,
    metrics: TrackAuditMetrics,
  ) => {
    const base = editList ?? createDefaultEditList(metrics.durationSec);
    const done = await runQuickRender(
      'audit',
      applyAuditFixes(base, fixes, metrics),
      i18n.t('studio:studioFallbacks.quickAudit'),
    );
    if (done) {
      setAuditOpen(false);
    }
  };

  const onNormalize = () => {
    const base = editList ?? createDefaultEditList(item?.durationSec ?? 180);
    void runQuickRender(
      'normalize',
      { ...base, loudnorm: { ...base.loudnorm, enabled: true } },
      i18n.t('studio:studioFallbacks.quickNormalize'),
    );
  };

  const onAutoTrim = () => {
    const base = editList ?? createDefaultEditList(item?.durationSec ?? 180);
    const cuts = autoTrimCuts(peaks, base.sourceDuration).filter(
      (cut) =>
        !base.cuts.some(
          (existing) =>
            Math.abs(existing.start - cut.start) < 0.05 &&
            Math.abs(existing.end - cut.end) < 0.05,
        ),
    );
    if (cuts.length === 0) {
      setQuickMsg(t('studio:studioStringsBatch37.noNewSilenceToTrim'));
      return;
    }
    void runQuickRender(
      'trim',
      { ...base, cuts: [...base.cuts, ...cuts] },
      i18n.t('studio:studioFallbacks.quickAutoTrim'),
    );
  };

  const isAudioClip = contentType === 'CLIP';
  const pinned = item ? isPinned(item) : false;
  const hasError = status === 'ERROR';
  const notReady = status != null && status !== 'READY' && !hasError;
  const isCurrent = currentId === `sound:${id}`;
  const isPlaying =
    isCurrent && (playerStatus === 'playing' || playerStatus === 'loading');
  const contentTypeLabel =
    selectableContentTypes(t).find((option) => option.id === contentType)
      ?.label ?? contentType;

  return {
    user,
    masteringEnabled,
    currentId,
    playerStatus,
    currentTime,
    playerDuration,
    setPlayerStatus,
    item,
    setItem,
    title,
    setTitle,
    description,
    setDescription,
    genre,
    setGenre,
    subGenres,
    setSubGenres,
    tags,
    setTags,
    contentType,
    setContentType,
    visibility,
    setVisibility,
    releaseDate,
    setReleaseDate,
    downloadsEnabled,
    setDownloadsEnabled,
    commentsEnabled,
    setCommentsEnabled,
    tab,
    setTab,
    saving,
    pinBusy,
    rotationBusy,
    playBusy,
    editList,
    peaks,
    quickBusy,
    quickMsg,
    revisionTick,
    status,
    save,
    togglePin,
    toggleRotation,
    moveToStash,
    startPlayback,
    onNormalize,
    onAutoTrim,
    auditOpen,
    setAuditOpen,
    loadAuditSource,
    onApplyAudit,
    isAudioClip,
    pinned,
    hasError,
    notReady,
    isCurrent,
    isPlaying,
    contentTypeLabel,
  };
}

export type SoundEditorState = ReturnType<typeof useSoundEditor>;
