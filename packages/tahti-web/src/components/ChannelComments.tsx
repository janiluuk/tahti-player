import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import {
  fetchChannelComments,
  postChannelComment,
} from '../api/channel-comments';
import { deleteComment } from '../api/comments';
import type { TrackComment } from '../api/types';
import { threadComments } from '../lib/commentThreads';
import { toastWithUndo } from '../lib/undoToast';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { CommentComposer, type CommentComposerHandle } from './CommentComposer';
import { CommentItem } from './CommentItem';
import { ConfirmDialog } from './ConfirmDialog';

export function ChannelComments({
  slug,
  isOwner,
}: {
  slug: string;
  isOwner: boolean;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const user = useAuthStore((s) => s.user);
  const openAuth = useAuthModalStore((s) => s.open);
  const [comments, setComments] = useState<TrackComment[] | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const composerRef = useRef<CommentComposerHandle>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchChannelComments(slug).then((result) => {
      if (!cancelled && result.data) {
        setComments(result.data.comments);
        setEnabled(result.data.commentsEnabled);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!comments || (!enabled && comments.length === 0)) {
    return null;
  }

  const pendingComment =
    comments.find((comment) => comment.id === pendingDeleteId) ?? null;

  const post = async (
    text: string,
    options: { isQuestion?: boolean; parentId?: string },
  ): Promise<boolean> => {
    const result = await postChannelComment(slug, text, options);
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    const created = result.data;
    setComments((current) => [...(current ?? []), created]);
    toastWithUndo(t('channel:channelComments.commentPosted'), {
      undo: () => deleteComment(created.id),
      undoneMessage: t('channel:channelComments.commentRemoved'),
      onUndone: () => {
        setComments((current) =>
          (current ?? []).filter((comment) => comment.id !== created.id),
        );
      },
    });
    return true;
  };

  const submit = async () => {
    const trimmed = body.trim();
    if (!trimmed) {
      return;
    }
    setPosting(true);
    const posted = await post(trimmed, { isQuestion: asking });
    setPosting(false);
    if (posted) {
      setBody('');
      setAsking(false);
    }
  };

  const remove = async (id: string) => {
    setDeletingId(id);
    const result = await deleteComment(id);
    setDeletingId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setComments((current) =>
      (current ?? []).filter((comment) => comment.id !== id),
    );
  };

  return (
    <section
      className="flex flex-col gap-3"
      aria-label={t('channel:channelComments.ariaLabel')}
    >
      <h2 className="text-sm font-semibold tracking-wide uppercase">
        {t('channel:channelComments.title')}
      </h2>
      {comments.length === 0 ? (
        <p
          className="text-foreground-secondary text-sm"
          data-testid="channel-comments-empty"
        >
          {enabled
            ? t('commentComposer.noComments')
            : t('channel:channelComments.emptyDisabled')}
        </p>
      ) : (
        <ul className="flex flex-col gap-4" data-testid="channel-comments">
          {threadComments(comments).map(({ comment, replies }) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              replies={replies}
              onDelete={
                user && (isOwner || comment.authorUsername === user.username)
                  ? () => setPendingDeleteId(comment.id)
                  : undefined
              }
              deleting={deletingId === comment.id}
              onReply={
                isOwner && enabled
                  ? (text) => post(text, { parentId: comment.id })
                  : undefined
              }
            />
          ))}
        </ul>
      )}
      {!enabled ? (
        comments.length > 0 ? (
          <p className="text-foreground-secondary text-sm">
            {t('channel:channelComments.emptyDisabled')}
          </p>
        ) : null
      ) : user ? (
        <CommentComposer
          ref={composerRef}
          value={body}
          onChange={setBody}
          onSubmit={() => void submit()}
          posting={posting}
          question={
            isOwner ? undefined : { checked: asking, onChange: setAsking }
          }
          ariaLabel={t('channel:channelComments.writeAria')}
          placeholder={t('channel:channelComments.placeholder')}
          data-testid="channel-comments-composer"
        />
      ) : (
        <Button
          variant="text"
          size="sm"
          className="self-start"
          onClick={() => openAuth('login')}
        >
          {t('channel:channelComments.logInToComment')}
        </Button>
      )}
      <ConfirmDialog
        isOpen={pendingDeleteId !== null}
        destructive
        title={t('channel:channelComments.removeTitle')}
        description={
          pendingComment?.body ??
          t('channel:channelComments.removeFallbackDescription')
        }
        confirmLabel={t('actions.remove')}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          const id = pendingDeleteId;
          if (!id) {
            return;
          }
          setPendingDeleteId(null);
          void remove(id);
        }}
      />
    </section>
  );
}
