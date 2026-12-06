import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';

import {
  cancelShowBooking,
  createEpisode,
  createShowBooking,
  fetchEpisodesForShow,
  fetchShowBookings,
  fetchShowSeriesById,
  patchShowSeries,
  type StudioEpisode,
  type StudioShowBooking,
  type StudioShowSeries,
} from '../../../api/shows';
import { uploadSoundFile } from '../../../api/studio';
import { uploadUserMediaFile } from '../../../api/user-media';
import { studioT } from '../../../lib/webT';

/** Loading, editing, booking and episode creation for one show series. */
export function useShowDetail(id: string) {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as {
    tab?: 'overview' | 'episodes' | 'recordings';
  };
  const showTab = search.tab ?? 'overview';
  const setShowTab = (
    tab: 'overview' | 'episodes' | 'recordings',
    edit?: boolean,
  ) => {
    void navigate({
      to: '/studio/shows/$id',
      params: { id },
      search: (prev: { edit?: boolean }) => ({
        ...((edit ?? prev.edit) ? { edit: true as const } : {}),
        ...(tab === 'overview' ? {} : { tab }),
      }),
    });
  };
  const [show, setShow] = useState<StudioShowSeries | null>(null);
  const [episodes, setEpisodes] = useState<StudioEpisode[]>([]);
  const [bookings, setBookings] = useState<StudioShowBooking[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [source, setSource] = useState<'upload' | 'broadcast'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagline, setTagline] = useState('');
  const [scheduleNote, setScheduleNote] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [backdropUrl, setBackdropUrl] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [backdropFile, setBackdropFile] = useState<File | null>(null);
  const [autoPublish, setAutoPublish] = useState(true);
  const [visibility, setVisibility] = useState<'PUBLIC' | 'FAN_ONLY'>('PUBLIC');
  const [episodeNumberEnabled, setEpisodeNumberEnabled] = useState(true);
  const [nextEpisodeNumberDraft, setNextEpisodeNumberDraft] = useState(1);
  const [savingMeta, setSavingMeta] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showLoadError, setShowLoadError] = useState<string | null>(null);
  const [episodesLoadError, setEpisodesLoadError] = useState<string | null>(
    null,
  );
  const [bookingsLoadError, setBookingsLoadError] = useState<string | null>(
    null,
  );
  const recordingCount = episodes.filter(
    (episode) => episode.source === 'broadcast',
  ).length;

  const reload = () => {
    setShowLoadError(null);
    setEpisodesLoadError(null);
    setBookingsLoadError(null);
    fetchShowSeriesById(id)
      .then((r) => {
        setShow(r.data);
        if (r.data) {
          setTitle(r.data.title);
          setDescription(r.data.description);
          setTagline(r.data.tagline ?? '');
          setScheduleNote(r.data.scheduleNote ?? '');
          setThumbnailUrl(r.data.coverUrl ?? '');
          setBackdropUrl(r.data.backdropUrl ?? '');
          setAutoPublish(r.data.autoPublish ?? true);
          setVisibility(r.data.visibility ?? 'PUBLIC');
          setEpisodeNumberEnabled(r.data.episodeNumberEnabled ?? true);
          setNextEpisodeNumberDraft(r.data.nextEpisodeNumber);
        }
      })
      .catch((err) => {
        setShow(null);
        setShowLoadError(
          err instanceof Error
            ? err.message
            : i18n.t('studio:useShowDetailLeftovers.couldNotLoadShow'),
        );
        toast.error(i18n.t('studio:toasts.couldNotLoadShow'));
      })
      .finally(() => setLoaded(true));
    fetchEpisodesForShow(id)
      .then((r) => {
        setEpisodes(r.data);
        setEpisodesLoadError(null);
      })
      .catch((err) => {
        setEpisodes([]);
        setEpisodesLoadError(
          err instanceof Error
            ? err.message
            : i18n.t('studio:useShowDetailLeftovers.couldNotLoadEpisodes'),
        );
        toast.error(i18n.t('studio:toasts.couldNotLoadEpisodes'));
      });
    const from = new Date().toISOString();
    const to = new Date(Date.now() + 14 * 24 * 3600_000).toISOString();
    fetchShowBookings(from, to)
      .then((r) => {
        setBookings(r.data.filter((b) => b.isMine));
        setBookingsLoadError(null);
      })
      .catch((err) => {
        setBookings([]);
        setBookingsLoadError(
          err instanceof Error
            ? err.message
            : i18n.t('studio:useShowDetailLeftovers.couldNotLoadBookings'),
        );
      });
  };

  useEffect(() => {
    reload();
  }, [id]);

  const nextEpisodeNumber = show?.nextEpisodeNumber ?? 1;
  const defaultEpisodeTitle = useMemo(() => {
    if (!show) {
      return '';
    }
    return `${show.title} — Episode ${nextEpisodeNumber}`;
  }, [show, nextEpisodeNumber]);

  const nextSlotHint = useMemo(() => {
    const upcoming = bookings
      .filter((b) => new Date(b.startAt).getTime() > Date.now())
      .sort(
        (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime(),
      )[0];
    if (!upcoming) {
      return null;
    }
    return upcoming;
  }, [bookings]);

  /** Uploads a picked image and returns its stored URL. A picked file is only
   * a local blob: preview until this runs, so it must never be saved as the
   * show's URL directly. */
  const uploadPicked = async (file: File | null, current: string) => {
    if (!file) {
      return current;
    }
    const result = await uploadUserMediaFile(file);
    if (!result.ok) {
      throw new Error(result.error);
    }
    return result.data.url;
  };

  const saveMeta = async () => {
    if (!show) {
      return;
    }
    setSavingMeta(true);
    try {
      const [coverUrl, backdrop] = await Promise.all([
        uploadPicked(thumbnailFile, thumbnailUrl.trim()),
        uploadPicked(backdropFile, backdropUrl.trim()),
      ]);
      const r = await patchShowSeries(show.id, {
        title: title.trim() || show.title,
        description: description.trim(),
        tagline: tagline.trim() || null,
        scheduleNote: scheduleNote.trim() || null,
        coverUrl: coverUrl || null,
        backdropUrl: backdrop || null,
        autoPublish,
        visibility,
        episodeNumberEnabled,
        // The server bumps the counter whenever an episode is created, so a
        // stale loaded value would rewind it; send it only when edited.
        ...(nextEpisodeNumberDraft !== show.nextEpisodeNumber
          ? { nextEpisodeNumber: nextEpisodeNumberDraft }
          : {}),
      });
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      setShow(r.data);
      setThumbnailUrl(r.data.coverUrl ?? '');
      setBackdropUrl(r.data.backdropUrl ?? '');
      setNextEpisodeNumberDraft(r.data.nextEpisodeNumber);
      setThumbnailFile(null);
      setBackdropFile(null);
      toast.success(i18n.t('studio:toasts.showDetailsSaved'));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : i18n.t('studio:useShowDetailLeftovers.couldNotSaveShow'),
      );
    } finally {
      setSavingMeta(false);
    }
  };

  const bookNextInterval = async () => {
    if (!show) {
      return;
    }
    setBusy(true);
    setMsg(null);
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 24);
    const end = new Date(start);
    end.setHours(end.getHours() + show.intervalHours);
    const r = await createShowBooking({
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      note: show.title,
      showType: show.showType,
    });
    setBusy(false);
    if (!r.ok) {
      setMsg(r.error);
      return;
    }
    const episode = await createEpisode({
      showId: show.id,
      source: 'broadcast',
      slotStartAt: r.data.startAt,
      slotEndAt: r.data.endAt,
      bookingId: r.data.id,
    });
    if (!episode.ok) {
      const cancel = await cancelShowBooking(r.data.id);
      setMsg(
        cancel.ok
          ? i18n.t('studio:studioBatch30i.episodeFailedReleased', {
              error: episode.error,
            })
          : i18n.t('studio:studioBatch30i.episodeFailedBooked', {
              error: episode.error,
            }),
      );
      reload();
      return;
    }
    void navigate({
      to: '/studio/shows/episodes/$episodeId',
      params: { episodeId: episode.data.id },
    });
  };

  const createNewEpisode = async () => {
    if (!show) {
      return;
    }
    if (source === 'upload' && !file) {
      toast.error(i18n.t('studio:toasts.chooseAudioFileToUpload'));
      return;
    }
    setBusy(true);
    setMsg(null);
    let soundId: string | null = null;
    try {
      if (source === 'upload' && file) {
        const up = await uploadSoundFile({ file, title: defaultEpisodeTitle });
        if (!up.ok) {
          toast.error(up.error);
          return;
        }
        soundId = up.itemId;
      }

      // Only a recorded episode takes the upcoming booking; an uploaded one
      // is not tied to a broadcast slot.
      const slot = source === 'broadcast' ? nextSlotHint : null;
      const ep = await createEpisode({
        showId: show.id,
        source,
        soundId,
        slotStartAt: slot?.startAt ?? null,
        slotEndAt: slot?.endAt ?? null,
        bookingId: slot?.id ?? null,
      });
      if (!ep.ok) {
        toast.error(
          soundId
            ? studioT()('studio:studioBatch30i.audioUploadedLater', {
                error: ep.error,
              })
            : ep.error,
        );
        return;
      }
      setCreateOpen(false);
      setFile(null);
      void navigate({
        to: '/studio/shows/episodes/$episodeId',
        params: { episodeId: ep.data.id },
      });
    } catch {
      toast.error(i18n.t('studio:toasts.couldNotCreateEpisode'));
    } finally {
      setBusy(false);
    }
  };

  return {
    show,
    episodes,
    setEpisodes,
    bookings,
    msg,
    createOpen,
    setCreateOpen,
    source,
    setSource,
    file,
    setFile,
    busy,
    title,
    setTitle,
    description,
    setDescription,
    tagline,
    setTagline,
    scheduleNote,
    setScheduleNote,
    thumbnailUrl,
    setThumbnailUrl,
    backdropUrl,
    setBackdropUrl,
    thumbnailFile,
    setThumbnailFile,
    backdropFile,
    setBackdropFile,
    autoPublish,
    setAutoPublish,
    visibility,
    setVisibility,
    episodeNumberEnabled,
    setEpisodeNumberEnabled,
    nextEpisodeNumberDraft,
    setNextEpisodeNumberDraft,
    savingMeta,
    loaded,
    showLoadError,
    episodesLoadError,
    bookingsLoadError,
    showTab,
    setShowTab,
    recordingCount,
    reload,
    nextEpisodeNumber,
    nextSlotHint,
    defaultEpisodeTitle,
    saveMeta,
    bookNextInterval,
    createNewEpisode,
  };
}

export type ShowDetailState = ReturnType<typeof useShowDetail>;
