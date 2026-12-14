import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';

import { isHeaderImageUrl } from '../../api/channel-design';
import { postTrackComment } from '../../api/client';
import { deleteComment } from '../../api/comments';
import { fetchPublicSoundDownload } from '../../api/public-sound-download';
import { checkoutPurchaseTier } from '../../api/purchase-tiers';
import { fetchDownloadGates } from '../../api/sound-download-gates';
import { type TahtiPlayable, type TrackComment } from '../../api/types';
import { normalizeColorScheme } from '../../lib/colorScheme';
import { buildCommentMarkers } from '../../lib/commentMarkers';
import { EMBED_PROVIDER_LABEL, embedSrcFor } from '../../lib/embedSrc';
import { placeholderArtworkUrl } from '../../lib/placeholderArt';
import { formatDuration } from '../../lib/playableToTrack';
import { soundIdFromPlayableId } from '../../lib/soundId';
import { assignStripeRedirectUrl } from '../../lib/stripeRedirect';
import { formatTimedCommentBody } from '../../lib/timedComment';
import { toastWithUndo } from '../../lib/undoToast';
import { resolveTrackAccessGate } from './resolveAccessGate';
import { type TrackDetailState } from './useTrackDetail';

export function buildTrackPage(t: TrackDetailState, playable: TahtiPlayable) {
  const {
    id,
    shareKey,
    user,
    playableId,
    detail,
    channel,
    profile,
    comments,
    setComments,
    commentsEnabled,
    commentBody,
    setCommentBody,
    setCommentBusy,
    setCommentError,
    deletingCommentId,
    setDeletingCommentId,
    setDetail,
    setDownloadBusy,
    setDownloadGates,
    setBuyBusy,
    setPwywOpen,
    setPwywAmt,
    setPurchaseBump,
    play,
    setStatus,
    seekTo,
    playQueueIndex,
    queue,
    router,
    currentId,
    status,
    currentTime,
    duration,
    rgb,
    tracklist,
    purchaseEntitled,
  } = t;

  const isCurrent = currentId === playableId;
  const isPlaying = isCurrent && (status === 'playing' || status === 'loading');
  const totalDuration = duration || playable.durationSec || 0;
  const elapsed = isCurrent ? currentTime : 0;
  const progress = isCurrent && totalDuration > 0 ? elapsed / totalDuration : 0;
  const isOwner = Boolean(user && detail?.channel.username === user.username);
  const accessGate = resolveTrackAccessGate(detail, {
    isOwner,
    purchaseEntitled,
  });
  // A cached/queued playable can still carry a stream URL from before the
  // gate applied, so the gate wins over the URL.
  const canPlay = Boolean(playable.streamUrl) && !accessGate;
  // EMBED_ONLY tracks (hearthis.at, Mixcloud, Spotify, Bandcamp) have no
  // Tahti-hosted audio — the provider's own widget is the only way to
  // play them, so the transport/waveform controls above are replaced by
  // that widget instead of staying disabled.
  const embedProvider = detail?.embedProvider ?? null;
  const embedUri = detail?.embedUri ?? null;
  const embedSrc =
    embedProvider && embedUri ? embedSrcFor(embedProvider, embedUri) : null;
  const embedLabel = embedProvider ? EMBED_PROVIDER_LABEL[embedProvider] : null;
  const clock = formatDuration(elapsed) || '0:00';
  const cover = playable.coverUrl ?? placeholderArtworkUrl(playable.id);
  const visualScheme = channel?.colorScheme
    ? normalizeColorScheme(channel.colorScheme)
    : undefined;
  // Per-track backdrop, set in Studio's track editor: a single image, a
  // gallery slideshow (same STATIC_SLIDESHOW mode + first-frame fidelity
  // as the public channel page — see ChannelView.tsx), or, when neither is
  // set, the animated visualizer over a gradient built from the track's
  // own cover art (blurred cover + a radial gradient tinted by its
  // dominant color).
  const showBackdropImage = isHeaderImageUrl(detail?.backgroundUrl);
  const showBackdropSlideshow =
    !showBackdropImage &&
    detail?.galleryMode === 'STATIC_SLIDESHOW' &&
    Boolean(detail?.slideshowUrls?.[0]);
  const ambient = rgb
    ? `radial-gradient(circle at 20% 10%, rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.55), transparent 55%), radial-gradient(circle at 80% 0%, rgba(${rgb[2]}, ${rgb[0]}, ${rgb[1]}, 0.35), transparent 50%)`
    : undefined;
  const commentMarkers = buildCommentMarkers(comments, totalDuration);
  const activeCueId = tracklist.reduce<string | null>((current, cue) => {
    if (cue.startSec == null || cue.startSec > elapsed) {
      return current;
    }
    return cue.id;
  }, null);
  // The edit dialog reads and saves through /api/me/sound (owner only);
  // there is no admin sound-edit route, so only the owner gets the button.
  const canEdit = isOwner;
  const artistLive = channel?.state === 'LIVE';
  const artistTracks = profile?.tracks ?? [];
  const relatedTracks = artistTracks
    .filter((track) => track.id !== id)
    .slice(0, 6);
  const relatedCollections = (profile?.collections ?? []).slice(0, 4);
  const artistIndex = artistTracks.findIndex((track) => track.id === id);
  const artistPrev =
    artistIndex > 0 ? artistTracks[artistIndex - 1] : undefined;
  const artistNext =
    artistIndex >= 0 && artistIndex < artistTracks.length - 1
      ? artistTracks[artistIndex + 1]
      : undefined;
  const queueIndex = queue.findIndex((item) => item.id === playableId);
  const queuePrevId =
    queueIndex > 0 ? soundIdFromPlayableId(queue[queueIndex - 1]?.id) : null;
  const queueNextId =
    queueIndex >= 0 && queueIndex < queue.length - 1
      ? soundIdFromPlayableId(queue[queueIndex + 1]?.id)
      : null;
  const canGoPrevious = Boolean(queuePrevId || artistPrev);
  const canGoNext = Boolean(queueNextId || artistNext);

  const openTrack = (trackId: string) => {
    void router.navigate({ to: '/t/$id', params: { id: trackId } });
  };

  const goPreviousTrack = () => {
    if (isCurrent && queuePrevId) {
      playQueueIndex(`sound:${queuePrevId}`);
      openTrack(queuePrevId);
      return;
    }
    if (artistPrev) {
      openTrack(artistPrev.id);
    }
  };

  const goNextTrack = () => {
    if (isCurrent && queueNextId) {
      playQueueIndex(`sound:${queueNextId}`);
      openTrack(queueNextId);
      return;
    }
    if (artistNext) {
      openTrack(artistNext.id);
    }
  };

  const togglePlayback = () => {
    if (!canPlay) {
      return;
    }
    if (isCurrent) {
      setStatus(isPlaying ? 'paused' : 'playing');
      return;
    }
    play(playable);
  };

  const seekFraction = (fraction: number) => {
    if (!canPlay) {
      return;
    }
    if (!isCurrent) {
      play(playable);
    }
    if (totalDuration > 0) {
      seekTo(fraction * totalDuration);
    }
  };

  const jumpTo = (seconds: number) => {
    if (!canPlay) {
      return;
    }
    if (!isCurrent) {
      play(playable);
    }
    seekTo(seconds);
  };

  /** Posts the hero's timed draft (or `bodyOverride`, e.g. a reaction).
   * `timed: false` posts a general comment from the list's composer, which
   * keeps its own draft and reports errors itself. Resolves to whether the
   * comment was posted. */
  const submitComment = async (
    bodyOverride?: string,
    {
      timed = true,
      isQuestion = false,
      parentId,
    }: { timed?: boolean; isQuestion?: boolean; parentId?: string } = {},
  ): Promise<boolean> => {
    const body = (bodyOverride ?? commentBody).trim();
    if (!body || !commentsEnabled || !user) {
      return false;
    }
    setCommentBusy(true);
    if (timed) {
      setCommentError(null);
    }
    // Embed-only tracks play in the provider's own widget, so Tahti never
    // observes a real playback position for them — stamping "[0:00]" on
    // every comment would be misleading, so those go in untimed.
    const stamped =
      embedSrc || !timed || parentId
        ? body
        : formatTimedCommentBody(clock, body);
    const result = await postTrackComment(id, stamped, shareKey, {
      isQuestion,
      parentId,
    });
    setCommentBusy(false);
    if (!result.ok) {
      if (timed) {
        setCommentError(result.error);
      } else {
        toast.error(result.error);
      }
      return false;
    }
    const created = result.data;
    setComments((current) => [...current, created]);
    if (timed) {
      setCommentBody('');
    }
    toastWithUndo(i18n.t('channel:channelComments.commentPosted'), {
      undo: () => deleteComment(created.id),
      undoneMessage: i18n.t('channel:channelComments.commentRemoved'),
      onUndone: () => {
        setComments((current) =>
          current.filter((comment) => comment.id !== created.id),
        );
      },
    });
    return true;
  };

  const canDeleteComment = (comment: TrackComment) =>
    Boolean(user && (isOwner || comment.authorUsername === user.username));

  const removeComment = async (commentId: string) => {
    setDeletingCommentId(commentId);
    const result = await deleteComment(commentId);
    setDeletingCommentId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setComments((current) =>
      current.filter((comment) => comment.id !== commentId),
    );
  };

  const shareTrack = async () => {
    const url = `${window.location.origin}/t/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(i18n.t('web:toasts.linkCopied'));
    } catch {
      toast.error(i18n.t('web:toasts.couldNotCopyLink'));
    }
  };

  const downloadTrack = async (gatesCleared = false) => {
    if (!detail) {
      return;
    }
    setDownloadBusy(true);
    if (!gatesCleared) {
      const gates = await fetchDownloadGates(detail.channelSlug, id);
      if (gates && !gates.canDownload) {
        setDownloadBusy(false);
        setDownloadGates(gates);
        return;
      }
    }
    const result = await fetchPublicSoundDownload(
      detail.channelSlug,
      id,
      shareKey,
    );
    setDownloadBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      if (result.downloadsDisabled) {
        setDetail({ ...detail, downloadsEnabled: false });
      }
      return;
    }
    const filename =
      result.filename ??
      `${detail.title.replace(/[^\w.\- ]+/g, '').trim() || 'track'}.wav`;
    const link = document.createElement('a');
    link.href = result.url;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const showDownload = detail?.downloadsEnabled !== false;

  const showBuyTrack =
    Boolean(detail?.accessMode === 'PURCHASE' && detail.purchaseTierId) &&
    !purchaseEntitled;

  const buyTrack = async (amountCentsOverride?: number) => {
    if (!detail?.purchaseTierId) {
      return;
    }
    if (!user) {
      toast.error(i18n.t('web:auth.signInToBuyTrack'));
      return;
    }
    setBuyBusy(true);
    const result = await checkoutPurchaseTier(
      detail.channel.username,
      detail.purchaseTierId,
      {
        trackTitle: detail.title,
        trackId: id,
        amountCents:
          amountCentsOverride ?? detail.purchaseTierPriceCents ?? undefined,
      },
    );
    setBuyBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if ('checkoutUrl' in result) {
      if (!assignStripeRedirectUrl(result.checkoutUrl)) {
        toast.error(i18n.t('web:toasts.checkoutNotStripe'));
      }
      return;
    }
    setPurchaseBump((value) => value + 1);
    toast.success(i18n.t('web:toasts.purchaseComplete'));
    await downloadTrack();
  };

  const startBuy = () => {
    if (detail?.purchaseTierPriceOptional) {
      setPwywAmt(((detail.purchaseTierPriceCents ?? 0) / 100).toFixed(2));
      setPwywOpen(true);
      return;
    }
    void buyTrack();
  };

  return {
    ...t,
    playable,
    isCurrent,
    isPlaying,
    totalDuration,
    elapsed,
    progress,
    canPlay,
    embedProvider,
    embedUri,
    embedSrc,
    embedLabel,
    clock,
    cover,
    visualScheme,
    showBackdropImage,
    showBackdropSlideshow,
    ambient,
    commentMarkers,
    activeCueId,
    isOwner,
    canEdit,
    artistLive,
    relatedTracks,
    relatedCollections,
    canGoPrevious,
    canGoNext,
    goPreviousTrack,
    goNextTrack,
    togglePlayback,
    seekFraction,
    jumpTo,
    submitComment,
    canDeleteComment,
    removeComment,
    deletingCommentId,
    shareTrack,
    downloadTrack,
    showDownload,
    showBuyTrack,
    buyTrack,
    startBuy,
    accessGate,
  };
}

export type TrackPage = ReturnType<typeof buildTrackPage>;
