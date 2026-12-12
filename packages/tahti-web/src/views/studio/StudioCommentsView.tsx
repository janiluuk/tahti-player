import { Link } from '@tanstack/react-router';
import { useEffect, useId, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  FilterChips,
  InlineError,
  MediaArtwork,
  Textarea,
  ViewShell,
} from '@tahti-player/ui';

import {
  fetchCommentInbox,
  markCommentInboxSeen,
  replyToInboxComment,
  type CommentInbox,
  type CommentInboxFilter,
  type CommentInboxItem,
} from '../../api/comment-inbox';
import { ListingDate } from '../../components/ListingDate';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';
import { useAuthStore } from '../../stores/authStore';

const FILTERS: CommentInboxFilter[] = ['all', 'questions', 'unanswered'];
const MAX_REPLY = 2000;

function InboxRow({
  item,
  onReplied,
}: {
  item: CommentInboxItem;
  onReplied: (item: CommentInboxItem) => void;
}) {
  const { t } = useTranslation('studio');
  const user = useAuthStore((state) => state.user);
  const replyId = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (!user || !text.trim()) {
      return;
    }
    setPending(true);
    setError(null);
    const result = await replyToInboxComment(item, text, {
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl ?? null,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setText('');
    setOpen(false);
    onReplied({
      ...item,
      answered: true,
      replies: [...item.replies, result.reply],
    });
  };

  return (
    <li
      className="border-border bg-background-secondary flex gap-3 rounded-[var(--radius-card)] border p-3"
      data-testid="comment-inbox-item"
    >
      <MediaArtwork
        src={item.authorAvatarUrl ?? undefined}
        seed={item.authorUsername}
        alt=""
        size="sm"
        className="size-9 min-w-9 rounded-full"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Link
            to="/u/$username"
            params={{ username: item.authorUsername }}
            className="font-semibold hover:underline"
          >
            {item.authorDisplayName}
          </Link>
          {item.isQuestion ? (
            <Badge
              variant="pill"
              color={item.answered ? 'secondary' : 'yellow'}
            >
              {t('studioComments.question')}
            </Badge>
          ) : null}
          {item.unread ? (
            <Badge variant="pill" color="cyan">
              {t('studioComments.new')}
            </Badge>
          ) : null}
          <span className="text-foreground-secondary">
            {t('studioComments.on')}{' '}
            <Link to={item.target.url} className="hover:underline">
              {item.target.title}
            </Link>
          </span>
          <ListingDate value={item.createdAt} className="ml-auto" />
        </div>
        <p className="text-sm whitespace-pre-wrap">{item.body}</p>
        {item.replies.length > 0 ? (
          <ul className="border-border/60 mt-1 flex flex-col gap-2 border-l-2 pl-3">
            {item.replies.map((reply) => (
              <li key={reply.id} className="text-sm">
                <span className="font-semibold">{reply.authorDisplayName}</span>{' '}
                <span className="whitespace-pre-wrap">{reply.body}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {open ? (
          <div className="mt-1 flex flex-col gap-2">
            <label htmlFor={replyId} className="sr-only">
              {t('studioComments.replyLabel', { name: item.authorDisplayName })}
            </label>
            <Textarea
              id={replyId}
              value={text}
              maxLength={MAX_REPLY}
              rows={3}
              onChange={(event) => setText(event.target.value)}
              placeholder={t('studioComments.replyPlaceholder')}
            />
            {error ? <InlineError>{error}</InlineError> : null}
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={pending || !text.trim()}
                onClick={() => void send()}
              >
                {t('studioComments.sendReply')}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setOpen(false)}
              >
                {t('studioComments.cancel')}
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
              {t('studioComments.reply')}
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

export function StudioCommentsView() {
  const { t } = useTranslation('studio');
  const [filter, setFilter] = useState<CommentInboxFilter>('all');
  const { data, error, loading, retry, mutate } =
    useSnapshotFetch<CommentInbox>(`studio-comment-inbox:${filter}`, async () =>
      apiResult(await fetchCommentInbox(filter)),
    );

  const hasUnread = (data?.unreadCount ?? 0) > 0;
  useEffect(() => {
    if (hasUnread) {
      void markCommentInboxSeen();
    }
  }, [hasUnread]);

  const replaceItem = (next: CommentInboxItem) =>
    mutate((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item) =>
              item.id === next.id ? next : item,
            ),
            unansweredQuestionCount: current.items.filter((item) =>
              item.id === next.id
                ? next.isQuestion && !next.answered
                : item.isQuestion && !item.answered,
            ).length,
          }
        : current!,
    );

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout mx-auto flex max-w-4xl flex-col gap-4 px-1 py-2">
        <ViewShell
          title={t('studioComments.title')}
          subtitle={t('studioComments.subtitle')}
          classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
        >
          <FilterChips
            aria-label={t('studioComments.filterLabel')}
            items={FILTERS.map((id) => ({
              id,
              label:
                id === 'questions' && data?.unansweredQuestionCount
                  ? `${t('studioComments.filters.questions')} (${data.unansweredQuestionCount})`
                  : t(`studioComments.filters.${id}`),
            }))}
            selected={filter}
            onChange={(next) => setFilter(next as CommentInboxFilter)}
          />
          {loading ? (
            <PageLoading />
          ) : error && !data ? (
            <PageError
              title={t('studioComments.loadError')}
              description={error}
              onRetry={retry}
            />
          ) : !data || data.items.length === 0 ? (
            <PageEmpty
              title={t('studioComments.emptyTitle')}
              description={t('studioComments.emptyDescription')}
            />
          ) : (
            <ul
              className="flex flex-col gap-3"
              aria-label={t('studioComments.title')}
            >
              {data.items.map((item) => (
                <InboxRow key={item.id} item={item} onReplied={replaceItem} />
              ))}
            </ul>
          )}
        </ViewShell>
      </div>
    </StudioGate>
  );
}
