import { Link } from '@tanstack/react-router';
import { ArrowRightIcon, MessagesSquareIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Box, ButtonLink } from '@tahti-player/ui';

import {
  fetchDiscussionTopics,
  type DiscussionTopic,
} from '../../api/governance-discussions';
import { PageEmpty, PageLoading } from '../PageStates';

const SHOWN = 10;

export function LatestDiscussionsPanel() {
  const { t } = useTranslation(['web', 'governance']);
  const [topics, setTopics] = useState<DiscussionTopic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void fetchDiscussionTopics().then((result) => {
      if (!cancelled) {
        setTopics(
          result.data
            .filter((topic) => topic.status === 'OPEN')
            .slice(0, SHOWN),
        );
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Box variant="secondary" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessagesSquareIcon
            size={18}
            aria-hidden
            className="text-foreground-secondary shrink-0"
          />
          <h2 className="text-base font-semibold">
            {t('governance:latestDiscussionsPanelText.latestDiscussions')}
          </h2>
        </div>
        <ButtonLink to="/governance/discussions" size="sm" variant="secondary">
          {t('governance:latestDiscussionsPanelText.allDiscussions')}
          <ArrowRightIcon size={14} aria-hidden className="ml-1.5" />
        </ButtonLink>
      </div>

      {loading ? (
        <PageLoading
          label={t('governance:latestDiscussionsPanelText.latestDiscussions')}
        />
      ) : topics.length === 0 ? (
        <PageEmpty
          title={t('governance:latestDiscussionsPanelText.latestDiscussions')}
          action={
            <ButtonLink
              to="/governance/discussions"
              size="sm"
              variant="secondary"
            >
              {t('governance:latestDiscussionsPanelText.allDiscussions')}
            </ButtonLink>
          }
        />
      ) : (
        <ul
          className="border-border divide-border divide-y overflow-hidden rounded-lg border"
          aria-label={t(
            'governance:latestDiscussionsPanelText.latestDiscussions',
          )}
        >
          {topics.map((topic) => (
            <li
              key={topic.id}
              className="hover:bg-background-tertiary/50 flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors"
            >
              <Link
                to="/governance/discussions/$id"
                params={{ id: topic.id }}
                className="min-w-0 flex-1 text-sm font-medium hover:underline"
              >
                {topic.title}
              </Link>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-foreground-secondary text-xs">
                  {t('governance:latestDiscussionsPanelBatch30.replyCount', {
                    count: topic.postCount,
                  })}
                </span>
                {topic.unreadCount ? (
                  <Badge variant="pill" color="orange">
                    {t('governance:latestDiscussionsPanelBatch30.newCount', {
                      count: topic.unreadCount,
                    })}
                  </Badge>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}
