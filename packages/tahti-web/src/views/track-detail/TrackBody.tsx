import { Link } from '@tanstack/react-router';
import { InfoIcon, MessageSquarePlus } from 'lucide-react';
import { useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, MediaArtwork } from '@tahti-player/ui';

import { CommentComposer } from '../../components/CommentComposer';
import { CommentItem } from '../../components/CommentItem';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageEmpty } from '../../components/PageStates';
import { ReleaseTrackStemsList } from '../../components/ReleaseTrackStemsList';
import { TrackAudience } from '../../components/TrackAudience';
import { cn } from '../../lib/cn';
import { commentAuthorAccent } from '../../lib/commentMarkers';
import { placeholderArtworkUrl } from '../../lib/placeholderArt';
import { formatDuration } from '../../lib/playableToTrack';
import { soundIdFromPlayableId } from '../../lib/soundId';
import { parseTimedComment } from '../../lib/timedComment';
import { useAuthModalStore } from '../../stores/authModalStore';
import { type TrackPage } from './buildTrackPage';
import { cueLabel } from './helpers';
import { TrackDetailsBlock } from './TrackDetailsBlock';
import { type TrackEngagement } from './useTrackEngagement';

export function TrackBody({
  page,
  engagement,
}: {
  page: TrackPage;
  engagement: TrackEngagement;
}) {
  const { t } = useTranslation('web');
  const {
    detail,
    comments,
    playable,
    tracklist,
    activeCueId,
    relatedTracks,
    relatedCollections,
    jumpTo,
    canDeleteComment,
    removeComment,
    deletingCommentId,
    user,
    commentsEnabled,
    commentBusy,
    submitComment,
  } = page;
  const openAuth = useAuthModalStore((s) => s.open);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState('');
  const postDraft = async () => {
    if (await submitComment(draft, { timed: false })) {
      setDraft('');
    }
  };
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const pendingComment =
    comments.find((comment) => comment.id === pendingDeleteId) ?? null;

  const infoContent = (
    <div className="flex flex-col">
      {tracklist.length > 0 ? (
        <ol className="flex flex-col gap-1.5 text-sm">
          {tracklist.map((cue) => (
            <li key={cue.id} className="flex flex-wrap items-baseline">
              <Button
                variant="text"
                onClick={() => {
                  if (cue.startSec != null) {
                    jumpTo(cue.startSec);
                  }
                }}
                className={cn(
                  'hover:text-primary-strong h-auto rounded-none p-0 text-left whitespace-normal hover:bg-transparent active:scale-100 active:bg-transparent',
                  cue.id === activeCueId && 'text-primary-strong font-medium',
                )}
              >
                {cue.startSec != null ? (
                  <span className="text-foreground-secondary mr-2 tabular-nums">
                    {formatDuration(cue.startSec)}
                  </span>
                ) : null}
                {cue.artist && cue.artistUsername
                  ? cue.title
                  : cueLabel(cue.artist, cue.title)}
              </Button>
              {cue.artist && cue.artistUsername ? (
                <>
                  <span className="mx-1">–</span>
                  <Link
                    to="/u/$username"
                    params={{ username: cue.artistUsername }}
                    className="text-primary-strong hover:underline"
                  >
                    {cue.artist}
                  </Link>
                </>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}

      <TrackDetailsBlock
        detail={detail}
        className={tracklist.length > 0 ? 'mt-6' : undefined}
      />

      {detail?.stems && detail.stems.length > 0 ? (
        <div className="mt-6">
          <ReleaseTrackStemsList
            stems={detail.stems}
            trackTitle={detail.title}
            artist={detail.artistName}
            coverUrl={detail.bannerUrl}
          />
        </div>
      ) : null}
    </div>
  );
  const infoTab = {
    id: 'info',
    label: t('trackBodyFields.info'),
    icon: <InfoIcon />,
    content: infoContent,
  };

  return (
    <section className="bg-background px-6 py-8 md:px-10">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          {detail?.description ? (
            <div className="mb-6 text-sm leading-relaxed whitespace-pre-wrap">
              {detail.description}
            </div>
          ) : null}

          <div>
            <h2 className="mb-4 text-sm font-semibold tracking-wide uppercase">
              {t('trackBody.comments')}
            </h2>
            {(() => {
              const sideComments = comments.filter(
                (comment) => parseTimedComment(comment.body).seconds == null,
              );
              if (sideComments.length === 0) {
                return (
                  <PageEmpty
                    title={t('trackDetail.commentsEmptyTitle')}
                    description={
                      comments.length > 0
                        ? t('trackBody.timedCommentsOnWaveform')
                        : t('trackDetail.commentsEmptyDescription')
                    }
                    action={
                      !commentsEnabled ? undefined : user ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => composerRef.current?.focus()}
                        >
                          <MessageSquarePlus size={16} aria-hidden />
                          {t('emptyActions.beFirstToComment')}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openAuth('login')}
                        >
                          {t('channelComments.logInToComment')}
                        </Button>
                      )
                    }
                  />
                );
              }
              return (
                <ul className="flex flex-col gap-4">
                  {sideComments.map((comment) => (
                    <CommentItem
                      key={comment.id}
                      comment={comment}
                      text={parseTimedComment(comment.body).text}
                      accentColor={commentAuthorAccent(comment.authorUsername)}
                      onDelete={
                        canDeleteComment(comment)
                          ? () => setPendingDeleteId(comment.id)
                          : undefined
                      }
                      deleting={deletingCommentId === comment.id}
                    />
                  ))}
                </ul>
              );
            })()}
            {commentsEnabled && user ? (
              <div className="mt-4">
                <CommentComposer
                  ref={composerRef}
                  value={draft}
                  onChange={setDraft}
                  onSubmit={() => void postDraft()}
                  posting={commentBusy}
                  ariaLabel={t('trackHeroStates.writeAComment')}
                  placeholder={t('uxFollowupsPages.trackCommentPlaceholder')}
                  data-testid="track-comments-composer"
                />
              </div>
            ) : commentsEnabled && comments.length > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={() => openAuth('login')}
              >
                {t('channelComments.logInToComment')}
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {detail?.channelSlug && playable.id ? (
            <TrackAudience
              channelSlug={detail.channelSlug}
              soundId={soundIdFromPlayableId(playable.id) ?? playable.id}
              leadingTabs={[infoTab]}
              iconOnlyTabs
              likeCount={engagement.likeCount}
              repostCount={engagement.repostCount}
            />
          ) : (
            infoContent
          )}
          {relatedCollections.length > 0 ? (
            <div>
              <h2 className="mb-3 text-sm font-semibold tracking-wide uppercase">
                {t('trackBody.collections')}
              </h2>
              <ul className="flex flex-col gap-3">
                {relatedCollections.map((collection) => (
                  <li key={collection.slug}>
                    <Link
                      to="/u/$username/c/$slug"
                      params={{
                        username: detail?.channel.username ?? '',
                        slug: collection.slug,
                      }}
                      className="hover:bg-background-secondary flex items-center gap-3 rounded-lg p-1"
                    >
                      <MediaArtwork
                        src={collection.coverUrl ?? undefined}
                        thumbSrc={collection.coverThumbUrl}
                        seed={collection.slug}
                        alt=""
                        size="md"
                        className="size-14 min-w-14 shrink-0 rounded"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {collection.name}
                        </span>
                        <span className="text-foreground-secondary block text-xs">
                          {collection.itemCount}{' '}
                          {collection.itemCount === 1 ? 'track' : 'tracks'}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {relatedTracks.length > 0 ? (
            <div>
              <h2 className="mb-3 text-sm font-semibold tracking-wide uppercase">
                {t('trackPageBatch31.moreFrom', { artist: playable.artist })}
              </h2>
              <ul className="flex flex-col gap-3">
                {relatedTracks.map((track) => (
                  <li key={track.id}>
                    <Link
                      to="/t/$id"
                      params={{ id: track.id }}
                      className="hover:bg-background-secondary flex items-center gap-3 rounded-lg p-1"
                    >
                      <MediaArtwork
                        src={track.bannerUrl ?? placeholderArtworkUrl(track.id)}
                        alt=""
                        size="md"
                        className="size-14 min-w-14 shrink-0 rounded"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {track.title}
                        </span>
                        {track.durationSec ? (
                          <span className="text-foreground-secondary text-xs tabular-nums">
                            {formatDuration(track.durationSec)}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
      <ConfirmDialog
        destructive
        isOpen={pendingDeleteId !== null}
        title={t('trackDetail.removeCommentTitle')}
        description={
          pendingComment?.body ?? t('trackDetail.removeCommentDescription')
        }
        confirmLabel={t('trackDetail.removeCommentConfirm')}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          const id = pendingDeleteId;
          if (!id) {
            return;
          }
          setPendingDeleteId(null);
          void removeComment(id);
        }}
      />
    </section>
  );
}
