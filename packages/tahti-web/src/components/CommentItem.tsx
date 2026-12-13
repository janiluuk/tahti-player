import { ReplyIcon, Trash2Icon } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, MediaArtwork, Textarea } from '@tahti-player/ui';

import type { TrackComment } from '../api/types';
import { cn } from '../lib/cn';
import { placeholderArtworkUrl } from '../lib/placeholderArt';
import { useAuthStore } from '../stores/authStore';
import { ListingDate } from './ListingDate';
import { ReportButton } from './ReportButton';

const REPLIES_SHOWN = 2;

/** One track or channel comment: avatar, name, date, text, a report button
 * on other people's comments, and a delete button when the viewer may
 * remove it. */
export function CommentItem({
  comment,
  text,
  meta,
  onDelete,
  deleting,
  className,
  style,
  accentColor,
  replies,
  onReply,
}: {
  comment: TrackComment;
  /** Body to show when the caller has stripped markup (e.g. a timestamp). */
  text?: string;
  /** Extra inline bits after the author, e.g. a jump-to-time button. */
  meta?: ReactNode;
  onDelete?: () => void;
  deleting?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Coloured left edge for side-panel comments. */
  accentColor?: string;
  /** Answers under this comment, shown indented. */
  replies?: TrackComment[];
  /** Lets the viewer answer under this comment (the artist on their own
   * track). Resolves to whether the reply was posted. */
  onReply?: (text: string) => Promise<boolean>;
}) {
  const { t } = useTranslation('web');
  const [replying, setReplying] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [allReplies, setAllReplies] = useState(false);
  const hiddenReplies =
    replies && !allReplies ? Math.max(0, replies.length - REPLIES_SHOWN) : 0;
  const shownReplies =
    replies && hiddenReplies > 0 ? replies.slice(0, REPLIES_SHOWN) : replies;
  const viewerUsername = useAuthStore((s) => s.user?.username);
  const isOwn = viewerUsername === comment.authorUsername;
  return (
    <li
      className={cn(
        'flex gap-3',
        accentColor && 'rounded-r-lg border-l-4 pl-3',
        className,
      )}
      style={{
        ...style,
        ...(accentColor ? { borderLeftColor: accentColor } : null),
      }}
      data-testid={accentColor ? 'side-comment' : undefined}
    >
      <span
        className={cn('inline-flex rounded-full', accentColor && 'p-0.5')}
        style={accentColor ? { backgroundColor: accentColor } : undefined}
      >
        <MediaArtwork
          src={
            comment.authorAvatarUrl ??
            placeholderArtworkUrl(comment.authorUsername)
          }
          alt=""
          size="sm"
          className="rounded-full"
        />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-sm font-semibold">
            {comment.authorDisplayName}
          </span>
          {meta}
          {comment.isQuestion ? (
            <Badge variant="pill" color="yellow">
              {t('commentThreads.question')}
            </Badge>
          ) : null}
          <ListingDate
            value={comment.createdAt}
            className="text-foreground-secondary text-xs"
          />
        </div>
        <p className="mt-1 text-sm">{text ?? comment.body}</p>
        {onReply && !replying ? (
          <Button
            variant="text"
            size="sm"
            className="mt-1 h-auto px-0"
            onClick={() => setReplying(true)}
          >
            <ReplyIcon size={14} aria-hidden className="mr-1.5" />
            {t('commentThreads.reply')}
          </Button>
        ) : null}
        {onReply && replying ? (
          <form
            className="mt-2 flex flex-col gap-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const body = replyDraft.trim();
              if (!body) {
                return;
              }
              setSendingReply(true);
              const posted = await onReply(body);
              setSendingReply(false);
              if (posted) {
                setReplyDraft('');
                setReplying(false);
              }
            }}
          >
            <Textarea
              aria-label={t('commentThreads.replyTo', {
                name: comment.authorDisplayName,
              })}
              value={replyDraft}
              rows={2}
              maxLength={2000}
              onChange={(e) => setReplyDraft(e.target.value)}
            />
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={sendingReply || !replyDraft.trim()}
              >
                {t('commentThreads.sendReply')}
              </Button>
              <Button
                type="button"
                variant="text"
                size="sm"
                onClick={() => {
                  setReplying(false);
                  setReplyDraft('');
                }}
              >
                {t('commentThreads.cancelReply')}
              </Button>
            </div>
          </form>
        ) : null}
        {replies && replies.length > 0 ? (
          <ul
            className="border-border/60 mt-3 flex flex-col gap-3 border-l-2 pl-3"
            aria-label={t('commentThreads.replies')}
            data-testid="comment-replies"
          >
            {shownReplies?.map((reply) => (
              <CommentItem key={reply.id} comment={reply} />
            ))}
          </ul>
        ) : null}
        {hiddenReplies > 0 ||
        (allReplies && replies && replies.length > REPLIES_SHOWN) ? (
          <Button
            type="button"
            variant="text"
            size="sm"
            className="mt-2"
            aria-expanded={allReplies}
            data-testid="comment-replies-toggle"
            onClick={() => setAllReplies((open) => !open)}
          >
            {allReplies
              ? t('commentThreads.showFewerReplies')
              : t('commentThreads.showMoreReplies', { count: hiddenReplies })}
          </Button>
        ) : null}
      </div>
      {isOwn ? null : (
        <ReportButton
          targetType="COMMENT"
          targetId={comment.id}
          label={t('commentItemLabels.reportTarget', {
            authorDisplayName: comment.authorDisplayName,
          })}
          defaultReason="HARASSMENT"
          variant="text"
        />
      )}
      {onDelete ? (
        <Button
          variant="text"
          size="sm"
          aria-label={t('commentItemLabels.deleteCommentByAuthordisplayname', {
            authorDisplayName: comment.authorDisplayName,
          })}
          disabled={deleting}
          onClick={onDelete}
        >
          <Trash2Icon
            className="text-accent-red-strong"
            size={14}
            aria-hidden
          />
        </Button>
      ) : null}
    </li>
  );
}
