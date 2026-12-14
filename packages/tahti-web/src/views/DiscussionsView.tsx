import { Link } from '@tanstack/react-router';
import {
  BellOffIcon,
  MessageSquareIcon,
  MessagesSquareIcon,
  PinIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, FilterChips, ViewShell } from '@tahti-player/ui';

import {
  fetchDiscussionTopics,
  markAllDiscussionsRead,
  type DiscussionTopic,
} from '../api/governance-discussions';
import {
  governanceAccentChip,
  GovernancePanel,
} from '../components/governance/GovernancePanel';
import { ListingDate } from '../components/ListingDate';
import { PageBackLink } from '../components/PageBackLink';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from '../components/PageStates';
import { cn } from '../lib/cn';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';

type TopicFilter = 'all' | 'open' | 'following' | 'closed';

const FILTER_IDS: TopicFilter[] = ['all', 'open', 'following', 'closed'];

function matchesFilter(topic: DiscussionTopic, filter: TopicFilter): boolean {
  switch (filter) {
    case 'open':
      return topic.status === 'OPEN';
    case 'closed':
      return topic.status === 'CLOSED';
    case 'following':
      return topic.following;
    default:
      return true;
  }
}

function TopicRow({ topic }: { topic: DiscussionTopic }) {
  const { t } = useTranslation(['web', 'community']);
  const unread = Boolean(topic.unreadCount);
  return (
    <li>
      <Link
        to="/governance/discussions/$id"
        params={{ id: topic.id }}
        className="group hover:bg-background-secondary/60 -mx-2 flex items-start gap-3 rounded-md px-2 py-3"
      >
        <span
          className={cn(
            'inline-flex size-9 shrink-0 items-center justify-center rounded-md',
            topic.status === 'CLOSED'
              ? 'bg-background-secondary text-foreground-secondary'
              : governanceAccentChip(unread ? 'orange' : 'cyan'),
          )}
        >
          {topic.pinned ? (
            <PinIcon
              size={16}
              aria-label={t('community:discussionsPage.pinned')}
            />
          ) : (
            <MessagesSquareIcon size={16} aria-hidden />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'font-display text-base group-hover:underline',
                unread ? 'font-bold' : 'font-semibold',
              )}
            >
              {topic.title}
            </span>
            {unread ? (
              <Badge variant="pill" color="orange">
                {t('community:discussionsViewBatch30.newReplyCount', {
                  count: topic.unreadCount,
                })}
              </Badge>
            ) : null}
            {topic.status === 'CLOSED' ? (
              <Badge variant="pill" color="secondary">
                {t('community:discussionsPage.closed')}
              </Badge>
            ) : null}
            {topic.following ? (
              <Badge variant="pill" color="secondary">
                {topic.muted ? (
                  <>
                    <BellOffIcon size={12} aria-hidden />{' '}
                    {t('community:discussionsPage.muted')}
                  </>
                ) : (
                  t('community:discussionsViewBatch30.following')
                )}
              </Badge>
            ) : null}
          </span>
          <span className="text-foreground-secondary flex flex-wrap items-center gap-x-1 text-xs">
            <span>
              {t('community:discussionsViewBatch30.startedBy', {
                name: topic.createdBy,
              })}{' '}
              ·{' '}
              {topic.lastReplyBy
                ? t('community:discussionsViewBatch30.lastReplyBy', {
                    name: topic.lastReplyBy,
                  })
                : t('community:discussionsViewBatch30.lastActivity')}
            </span>
            <ListingDate value={topic.lastPostAt} />
          </span>
        </span>
        <span className="text-foreground-secondary flex shrink-0 items-center gap-1 self-center text-xs">
          <MessageSquareIcon size={14} aria-hidden />
          {t('community:discussionsViewBatch30.replyCount', {
            count: topic.postCount,
          })}
        </span>
      </Link>
    </li>
  );
}

export function DiscussionsView() {
  const { t } = useTranslation(['web', 'community']);
  const user = useAuthStore((s) => s.user);
  const [topics, setTopics] = useState<DiscussionTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<TopicFilter>('all');
  const shown = useMemo(
    () => topics.filter((topic) => matchesFilter(topic, filter)),
    [topics, filter],
  );

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void fetchDiscussionTopics().then((result) => {
      setTopics(result.data);
      setLoadError(
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
      );
      setLoading(false);
    });
  }, [user, attempt]);

  const retry = () => setAttempt((n) => n + 1);
  const filterLabels: Record<TopicFilter, string> = {
    all: t('community:discussionsViewBatch30.filterAll'),
    open: t('community:discussionsViewBatch30.filterOpen'),
    following: t('community:discussionsViewBatch30.following'),
    closed: t('community:discussionsViewBatch30.filterClosed'),
  };
  const filters = FILTER_IDS.map((id) => ({ id, label: filterLabels[id] }));

  return (
    <div className="flex w-full flex-col gap-4">
      <PageBackLink
        to="/governance"
        label={t('community:discussionsPage.governance')}
      />
      <ViewShell
        title={t('community:discussionsPage.discussions')}
        classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
      >
        <p className="text-foreground-secondary text-sm">
          {t('community:discussionsPage.topicsTheBoardOpenedFor')}
        </p>
        {!user ? (
          <PageEmpty
            icon="inbox"
            title={t('empties.signInToReadTheDiscussions')}
            description={t('empties.discussionsAreOpenToTahtiRy')}
            action={
              <Button
                onClick={() => useAuthModalStore.getState().open('login')}
              >
                {t('community:discussionsPage.signIn')}
              </Button>
            }
          />
        ) : loading ? (
          <PageLoading label={t('loading.loadingDiscussions')} />
        ) : loadError && topics.length === 0 ? (
          <PageError
            title={t('loadErrors.couldNotLoadTheDiscussions')}
            description={loadError}
            onRetry={retry}
          />
        ) : (
          <>
            {loadError ? (
              <PageErrorBanner
                title={t('loadErrors.couldNotRefreshTheDiscussions')}
                description={loadError}
                onRetry={retry}
              />
            ) : null}
            {topics.length === 0 ? (
              <PageEmpty
                icon="inbox"
                title={t('empties.noDiscussionsYet')}
                description={t('empties.whenTheBoardOpensATopic')}
              />
            ) : (
              <GovernancePanel
                title={t('community:discussionsPage.discussionTopics')}
                icon={MessagesSquareIcon}
                accent="cyan"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <FilterChips
                    items={filters}
                    selected={filter}
                    onChange={(id) => setFilter(id as TopicFilter)}
                    aria-label={t(
                      'community:discussionsPage.filterDiscussions',
                    )}
                  />
                  {topics.some((topic) => topic.unreadCount) ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void markAllDiscussionsRead().then((result) => {
                          if (!result.ok) {
                            toast.error(result.error);
                            return;
                          }
                          setTopics((all) =>
                            all.map((topic) => ({ ...topic, unreadCount: 0 })),
                          );
                        })
                      }
                    >
                      {t('community:discussionsPage.markAllRead')}
                    </Button>
                  ) : null}
                </div>
                {shown.length === 0 ? (
                  <PageEmpty
                    icon="inbox"
                    title={t('empties.noTopicsHere')}
                    description={t('empties.tryAnotherFilter')}
                    action={
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setFilter('all')}
                      >
                        {t('community:discussionsPage.showAll')}
                      </Button>
                    }
                  />
                ) : (
                  <ul
                    className="divide-border flex flex-col divide-y"
                    aria-label={t('community:discussionsPage.discussionTopics')}
                  >
                    {shown.map((topic) => (
                      <TopicRow key={topic.id} topic={topic} />
                    ))}
                  </ul>
                )}
              </GovernancePanel>
            )}
          </>
        )}
      </ViewShell>
    </div>
  );
}
