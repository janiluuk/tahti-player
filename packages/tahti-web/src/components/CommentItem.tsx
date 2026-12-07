import { Trash2Icon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, MediaArtwork } from '@tahti-player/ui';

import type { TrackComment } from '../api/types';
import { cn } from '../lib/cn';
import { placeholderArtworkUrl } from '../lib/placeholderArt';
import { useAuthStore } from '../stores/authStore';
import { ListingDate } from './ListingDate';
import { ReportButton } from './ReportButton';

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
}) {
  const { t } = useTranslation('web');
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
            <Badge color="yellow">{t('commentThreads.question')}</Badge>
          ) : null}
          <ListingDate
            value={comment.createdAt}
            className="text-foreground-secondary text-xs"
          />
        </div>
        <p className="mt-1 text-sm">{text ?? comment.body}</p>
        {replies && replies.length > 0 ? (
          <ul
            className="border-border/60 mt-3 flex flex-col gap-3 border-l-2 pl-3"
            aria-label={t('commentThreads.replies')}
            data-testid="comment-replies"
          >
            {replies.map((reply) => (
              <CommentItem key={reply.id} comment={reply} />
            ))}
          </ul>
        ) : null}
      </div>
      {isOwn ? null : (
        <ReportButton
          targetType="COMMENT"
          targetId={comment.id}
          label={`comment by ${comment.authorDisplayName}`}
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
