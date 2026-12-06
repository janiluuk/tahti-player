import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { StoryCard, StoryRow } from '@tahti-player/ui';

import {
  fetchCommunityStories,
  type CommunityStory,
} from '../../api/community-stories';
import { postActivityLabel } from '../../lib/postLabels';
import { storyDate } from '../../lib/storyDate';
import { PageEmpty, PageError, PageLoading } from '../PageStates';
import { CommunityStoryDialog } from './CommunityStoryDialog';

type Load =
  | { state: 'loading' }
  | { state: 'error'; reason: string }
  | { state: 'ready'; stories: CommunityStory[] };

/** The newest posts from every artist as wide story cards, at the top of
 * Discover's Feed tab. */
export function CommunityStoriesWidget() {
  const { t } = useTranslation(['web', 'discover']);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoad({ state: 'loading' });
    void fetchCommunityStories().then(({ data, meta }) => {
      if (cancelled) {
        return;
      }
      const reason = meta.source === 'api' ? (meta.reason ?? null) : null;
      setLoad(
        reason && data.length === 0
          ? { state: 'error', reason }
          : { state: 'ready', stories: data },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (load.state !== 'ready' || load.stories.length === 0) {
    return (
      <section
        aria-label={t('discover:discover.communityStories')}
        data-testid="community-stories"
        className="flex flex-col gap-3"
      >
        <h2 className="text-xl font-bold">
          {t('discover:discover.communityStories')}
        </h2>
        {load.state === 'loading' ? (
          <PageLoading label={t('discover:discover.storiesLoading')} />
        ) : load.state === 'error' ? (
          <PageError
            title={t('discover:discover.storiesLoadError')}
            description={load.reason}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : (
          <PageEmpty title={t('discover:discover.emptyStories')} />
        )}
      </section>
    );
  }

  return (
    <>
      <StoryRow
        title={t('discover:discover.communityStories')}
        data-testid="community-stories"
      >
        {load.stories.map((story, index) => (
          <StoryCard
            key={story.id}
            index={index}
            imageSrc={story.imageUrl}
            artworkSeed={story.id}
            kind={postActivityLabel(story.category, t)}
            date={storyDate(story.publishAt)}
            title={story.title ?? story.excerpt}
            onOpen={() => setOpenId(story.id)}
            openLabel={
              story.title
                ? t('feedStory.readTitle', { title: story.title })
                : t('postLabels.readStory')
            }
            excerpt={story.title ? story.excerpt : undefined}
            authorName={story.author.displayName || story.author.username}
            authorAvatarSrc={story.author.avatarUrl}
            renderAuthor={(row) => (
              <Link
                to="/u/$username"
                params={{ username: story.author.username }}
                className="hover:text-foreground w-fit"
              >
                {row}
              </Link>
            )}
          />
        ))}
      </StoryRow>
      <CommunityStoryDialog
        stories={load.stories}
        openId={openId}
        onOpen={setOpenId}
        onClose={() => setOpenId(null)}
      />
    </>
  );
}
