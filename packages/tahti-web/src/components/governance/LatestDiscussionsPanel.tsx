import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, ButtonLink, SectionShell } from '@tahti-player/ui';

import {
  fetchDiscussionTopics,
  type DiscussionTopic,
} from '../../api/governance-discussions';

const SHOWN = 3;

/** Governance: the most active open discussions, so members see new topics
 * and replies without opening the list. Hidden when there are none or the
 * list can't load (Discussions has its own error state). */
export function LatestDiscussionsPanel() {
  const { t } = useTranslation(['web', 'governance']);
  const [topics, setTopics] = useState<DiscussionTopic[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetchDiscussionTopics().then((result) => {
      if (!cancelled) {
        setTopics(
          result.data
            .filter((topic) => topic.status === 'OPEN')
            .slice(0, SHOWN),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (topics.length === 0) {
    return null;
  }

  return (
    <SectionShell
      title={t('governance:latestDiscussionsPanelText.latestDiscussions')}
    >
      <ul
        className="flex flex-col gap-2"
        aria-label={t(
          'governance:latestDiscussionsPanelText.latestDiscussions',
        )}
      >
        {topics.map((topic) => (
          <li key={topic.id} className="flex flex-wrap items-center gap-2">
            <Link
              to="/governance/discussions/$id"
              params={{ id: topic.id }}
              className="font-medium hover:underline"
            >
              {topic.title}
            </Link>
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
          </li>
        ))}
      </ul>
      <div className="mt-3">
        <ButtonLink to="/governance/discussions" size="sm" variant="secondary">
          {t('governance:latestDiscussionsPanelText.allDiscussions')}
        </ButtonLink>
      </div>
    </SectionShell>
  );
}
