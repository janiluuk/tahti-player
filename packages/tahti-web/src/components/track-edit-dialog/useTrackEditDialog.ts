import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';

import { parseCredits } from '../../api/distribution';
import { setSoundAccess, type SoundAccess } from '../../api/purchase-tiers';
import { fetchHearthisTrackById } from '../../api/sources';
import {
  fetchEditorDraft,
  fetchEditorSource,
  fetchMyRadioSubmissions,
  fetchStudioSound,
  patchStudioSound,
  renderEditorDraft,
  submitTrackToRadioRotation,
  type RadioSubmission,
} from '../../api/studio';
import type {
  EditList,
  StudioSound,
  StudioSoundPatch,
} from '../../api/studio-types';
import { createDefaultEditList } from '../../api/studio-types';
import { autoTrimCuts } from '../../lib/autoTrimCuts';
import { playableFromStudioHearthis } from '../../lib/embedPlayback';
import { capitalizeGenre } from '../../lib/genres';
import {
  releaseDateFromReleasedAt,
  releasedAtFromReleaseDate,
} from '../../lib/releasedAt';
import { webT } from '../../lib/webT';
import { useMasteringFeatureStore } from '../../plugins/mastering/store';
import { useAuthStore } from '../../stores/authStore';
import { usePlayerStore } from '../../stores/playerStore';
import {
  analysisFormFromSound,
  analysisPatchFromForm,
  EMPTY_TRACK_ANALYSIS,
  type TrackAnalysisForm,
} from './trackAnalysisFields';

/** The date input edits a `YYYY-MM-DD` string; `releasedAt` is derived on save. */
type TrackEditForm = Omit<StudioSoundPatch, 'releasedAt'> & {
  releaseDate?: string;
};

function accessFromSound(sound: StudioSound): SoundAccess {
  const accessMode = sound.accessMode ?? 'FREE';
  return {
    accessMode,
    purchaseTierId:
      accessMode === 'PURCHASE' ? (sound.purchaseTierId ?? null) : null,
  };
}

export type Tab = 'basics' | 'tracklist' | 'sharing' | 'advanced';

export const TAB_ORDER: Tab[] = ['basics', 'tracklist', 'sharing', 'advanced'];

/** Loading, editing, playback and quick-render state for the track edit
 * dialog, shared across its per-tab components. */
export function useTrackEditDialog(
  soundId: string | null,
  onSaved?: (item: StudioSound) => void,
) {
  const masteringEnabled = useMasteringFeatureStore((state) => state.enabled);
  const user = useAuthStore((state) => state.user);
  const play = usePlayerStore((state) => state.play);
  const setPlayerStatus = usePlayerStore((state) => state.setStatus);
  const seekTo = usePlayerStore((state) => state.seekTo);
  const currentId = usePlayerStore((state) => state.currentId);
  const playerStatus = usePlayerStore((state) => state.status);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const playerDuration = usePlayerStore((state) => state.duration);
  const isOpen = Boolean(soundId);
  const [tab, setTab] = useState<Tab>('basics');
  const [item, setItem] = useState<StudioSound | null>(null);
  const [form, setForm] = useState<TrackEditForm>({});
  const [access, setAccess] = useState<SoundAccess>({
    accessMode: 'FREE',
    purchaseTierId: null,
  });
  const [analysis, setAnalysis] =
    useState<TrackAnalysisForm>(EMPTY_TRACK_ANALYSIS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  // Only the initial load failure stays inline — it can leave the dialog
  // with nothing else to show. Save/upload/submit results go to a toast
  // instead of a message left sitting in the form (see save() and the
  // radio-submission handler below).
  const [loadError, setLoadError] = useState<string | null>(null);
  const [radioSubmission, setRadioSubmission] =
    useState<RadioSubmission | null>(null);
  const [submittingToRadio, setSubmittingToRadio] = useState(false);
  const [downloadingEmbed, setDownloadingEmbed] = useState(false);
  const [editList, setEditList] = useState<EditList | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [quickBusy, setQuickBusy] = useState<'normalize' | 'trim' | null>(null);
  const [revisionTick, setRevisionTick] = useState(0);
  const [playBusy, setPlayBusy] = useState(false);
  const isDjMix = form.contentType === 'DJ_SET';
  const isAudioClip = form.contentType === 'CLIP';
  const visibleTabOrder = isDjMix
    ? TAB_ORDER
    : TAB_ORDER.filter((tabId) => tabId !== 'tracklist');

  useEffect(() => {
    if (!soundId) {
      setRadioSubmission(null);
      return;
    }
    let cancelled = false;
    void fetchMyRadioSubmissions().then(({ data }) => {
      if (cancelled) {
        return;
      }
      const latest = data.find((s) => s.sound.id === soundId);
      setRadioSubmission(latest ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [soundId]);

  useEffect(() => {
    if (!isDjMix && tab === 'tracklist') {
      setTab('basics');
    }
  }, [isDjMix, tab]);

  useEffect(() => {
    if (!soundId) {
      setItem(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setTab('basics');
    void fetchStudioSound(soundId)
      .then((res) => {
        if (cancelled) {
          return;
        }
        setItem(res.data);
        setForm({
          title: res.data.title,
          description: res.data.description ?? '',
          artistName: res.data.artistName ?? '',
          genre: res.data.genre ? capitalizeGenre(res.data.genre) : '',
          subGenres: res.data.subGenres ?? [],
          tags: res.data.tags ?? [],
          credits: parseCredits(res.data.credits ?? []),
          venueId: res.data.venueId ?? null,
          contentType: res.data.contentType ?? 'TRACK',
          license: res.data.license ?? '',
          isPublic: res.data.isPublic ?? true,
          releaseDate: releaseDateFromReleasedAt(res.data.releasedAt),
          downloadsEnabled: res.data.downloadsEnabled,
          followToDownload: res.data.followToDownload ?? false,
          repostToDownload: res.data.repostToDownload ?? false,
          isFallback: res.data.isFallback ?? false,
          commentsEnabled: res.data.commentsEnabled ?? true,
          selectsOptIn: res.data.selectsOptIn ?? false,
          topListsEligible: res.data.topListsEligible ?? true,
          bannerUrl: res.data.bannerUrl ?? '',
          backgroundUrl: res.data.backgroundUrl ?? '',
          tracklist: res.data.tracklist ?? [],
        });
        setAccess(accessFromSound(res.data));
        setAnalysis(analysisFormFromSound(res.data));
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : webT()('apiErrors.trackLoadFailed'),
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [soundId]);

  useEffect(() => {
    if (!soundId) {
      setEditList(null);
      setPeaks([]);
      return;
    }
    let cancelled = false;
    void fetchEditorDraft(soundId).then((res) => {
      if (cancelled) {
        return;
      }
      setEditList(res.data.editList);
      const level = res.data.editorPeaks?.levels?.[0];
      setPeaks(level && level.length > 0 ? level : []);
    });
    return () => {
      cancelled = true;
    };
  }, [soundId]);

  const updateArtwork = (url: string) => {
    setForm((current) => ({ ...current, bannerUrl: url }));
    setItem((current) => (current ? { ...current, bannerUrl: url } : current));
    if (item) {
      onSaved?.({ ...item, bannerUrl: url });
    }
  };

  const downloadHearthisEmbed = async () => {
    if (!item || item.embedProvider !== 'HEARTHIS' || !item.embedUri) {
      return;
    }
    setDownloadingEmbed(true);
    const track = await fetchHearthisTrackById(item.embedUri);
    setDownloadingEmbed(false);
    if (!track?.streamUrl) {
      toast.error(i18n.t('web:toasts.hearthisNotDownloadable'));
      return;
    }
    const link = document.createElement('a');
    link.href = track.streamUrl;
    link.download = `${item.title || 'hearthis-track'}.audio`;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const isCurrentPlayable = currentId === `sound:${soundId}`;
  const isPlaying =
    isCurrentPlayable &&
    (playerStatus === 'playing' || playerStatus === 'loading');

  const startPlayback = async (startAt?: number) => {
    if (!item || !soundId) {
      return;
    }
    const playableId = `sound:${soundId}`;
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
    const { data } = await fetchEditorSource(soundId);
    setPlayBusy(false);
    play({
      id: playableId,
      kind: 'sound',
      title: item.title,
      artist: item.artistName || '',
      coverUrl: item.bannerUrl ?? undefined,
      streamUrl: data.url,
      protocol: data.url.includes('.m3u8') ? 'hls' : 'https',
    });
    if (startAt !== undefined) {
      seekTo(startAt);
    }
  };

  const runQuickEdit = async (
    kind: 'normalize' | 'trim',
    next: EditList,
    label: string,
  ) => {
    if (!soundId) {
      return;
    }
    setQuickBusy(kind);
    const result = await renderEditorDraft(soundId, next, label);
    setQuickBusy(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setEditList(next);
    toast.success(i18n.t('web:toasts.queuedAsNewVersion'));
    setRevisionTick((tick) => tick + 1);
  };

  const onNormalize = () => {
    const base = editList ?? createDefaultEditList(item?.durationSec ?? 180);
    void runQuickEdit(
      'normalize',
      { ...base, loudnorm: { ...base.loudnorm, enabled: true } },
      'Quick normalize',
    );
  };

  const onAutoTrim = () => {
    const base = editList ?? createDefaultEditList(item?.durationSec ?? 180);
    const cuts = autoTrimCuts(peaks, base.sourceDuration);
    if (cuts.length === 0) {
      toast.info(i18n.t('web:toasts.noSilenceDetected'));
      return;
    }
    void runQuickEdit(
      'trim',
      { ...base, cuts: [...base.cuts, ...cuts] },
      'Quick auto-trim',
    );
  };

  const submitToRadioRotation = () => {
    if (!soundId) {
      return;
    }
    setSubmittingToRadio(true);
    void submitTrackToRadioRotation(soundId)
      .then((result) => {
        if (result.ok) {
          toast.success(i18n.t('web:toasts.radioSubmittedForReview'));
          setRadioSubmission({
            id: 'pending-local',
            status: 'PENDING',
            rejectionNote: null,
            createdAt: new Date().toISOString(),
            sound: { id: soundId, title: form.title ?? '' },
          });
        } else {
          toast.error(result.error);
        }
      })
      .finally(() => setSubmittingToRadio(false));
  };

  const save = async () => {
    if (!soundId || !item || !form.title?.trim()) {
      return;
    }
    const analysisPatch = analysisPatchFromForm(analysis);
    if (!analysisPatch.ok) {
      toast.error(analysisPatch.error);
      return;
    }
    setSaving(true);
    const { license, releaseDate, ...metadata } = form;
    const trimmedCredits = (form.credits ?? [])
      .map((credit) => {
        const handle = credit.artistUsername
          ?.trim()
          .replace(/^@/, '')
          .toLowerCase();
        return {
          role: credit.role,
          name: credit.name.trim(),
          ...(handle && /^[a-z0-9_-]{2,32}$/.test(handle)
            ? { artistUsername: handle }
            : {}),
        };
      })
      .filter((credit) => credit.name.length > 0);
    const result = await patchStudioSound(soundId, {
      ...metadata,
      ...analysisPatch.patch,
      ...(license ? { license } : {}),
      title: form.title.trim(),
      artistName: form.artistName?.trim() || null,
      credits: trimmedCredits,
      genre: form.genre?.trim() || null,
      ...releasedAtFromReleaseDate(releaseDate),
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    const savedAccess = accessFromSound(item);
    if (
      access.accessMode !== savedAccess.accessMode ||
      access.purchaseTierId !== savedAccess.purchaseTierId
    ) {
      const accessResult = await setSoundAccess(soundId, access);
      if (!accessResult.ok) {
        toast.error(accessResult.error);
        result.data.accessMode = savedAccess.accessMode;
        result.data.purchaseTierId = savedAccess.purchaseTierId;
        setAccess(savedAccess);
      } else {
        result.data.accessMode = access.accessMode;
        result.data.purchaseTierId = access.purchaseTierId;
      }
    }
    setItem(result.data);
    setAnalysis(analysisFormFromSound(result.data));
    setForm((current) => ({
      ...current,
      title: result.data.title,
      description: result.data.description ?? '',
      artistName: result.data.artistName ?? '',
      genre: result.data.genre ?? '',
      subGenres: result.data.subGenres ?? [],
      tags: result.data.tags ?? [],
      credits: parseCredits(result.data.credits ?? []),
      venueId: result.data.venueId ?? null,
      contentType: result.data.contentType ?? current.contentType,
      license: result.data.license ?? '',
      isPublic: result.data.isPublic ?? true,
      releaseDate: releaseDateFromReleasedAt(result.data.releasedAt),
      downloadsEnabled: result.data.downloadsEnabled,
      followToDownload: result.data.followToDownload ?? false,
      repostToDownload: result.data.repostToDownload ?? false,
      isFallback: result.data.isFallback ?? false,
      commentsEnabled: result.data.commentsEnabled ?? true,
      bannerUrl: result.data.bannerUrl ?? '',
      backgroundUrl: result.data.backgroundUrl ?? '',
      tracklist: result.data.tracklist ?? [],
    }));
    toast.success(i18n.t('web:toasts.trackDetailsSaved'));
    onSaved?.(result.data);
  };

  return {
    masteringEnabled,
    user,
    isOpen,
    tab,
    setTab,
    item,
    form,
    setForm,
    access,
    setAccess,
    analysis,
    setAnalysis,
    loading,
    saving,
    playlistOpen,
    setPlaylistOpen,
    loadError,
    radioSubmission,
    submittingToRadio,
    downloadingEmbed,
    editList,
    peaks,
    quickBusy,
    revisionTick,
    playBusy,
    isDjMix,
    isAudioClip,
    visibleTabOrder,
    updateArtwork,
    downloadHearthisEmbed,
    isCurrentPlayable,
    isPlaying,
    currentTime,
    playerDuration,
    startPlayback,
    setPlayerStatus,
    onNormalize,
    onAutoTrim,
    submitToRadioRotation,
    save,
  };
}

export type TrackEditDialogState = ReturnType<typeof useTrackEditDialog>;
