import { SendIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Badge, Button, Select, Textarea } from '@tahti-player/ui';

import {
  fetchSocialPosts,
  postToSocial,
  type SocialAutoPostSettings,
  type SocialPostLog,
  type SocialPostPlatform,
} from '../../api/social-autopost';
import { PageEmpty, PageError } from '../../components/PageStates';
import { dateLocaleTag } from '../../lib/locale';

const PLATFORM_NAMES: Record<SocialPostPlatform, string> = {
  MASTODON: 'Mastodon',
  BLUESKY: 'Bluesky',
  TWITTER: 'X / Twitter',
  INSTAGRAM: 'Instagram',
};

const PLATFORM_KEYS: Record<SocialPostPlatform, keyof SocialAutoPostSettings> =
  {
    MASTODON: 'mastodon',
    BLUESKY: 'bluesky',
    TWITTER: 'twitter',
    INSTAGRAM: 'instagram',
  };

const STATE_BADGE = {
  SENT: { label: 'settings:socialPostNowBatch32.stateSent', color: 'green' },
  PENDING: {
    label: 'settings:socialPostNowBatch32.stateQueued',
    color: 'orange',
  },
  FAILED: { label: 'settings:socialPostNowBatch32.stateFailed', color: 'red' },
} as const satisfies Record<
  SocialPostLog['state'],
  { label: string; color: 'green' | 'orange' | 'red' }
>;

const TRIGGER_LABEL_KEYS = {
  manual: 'settings:socialPostNowBatch32.triggerManual',
  release_published: 'settings:socialPostNowBatch32.triggerReleasePublished',
  channel_live: 'settings:socialPostNowBatch32.triggerChannelLive',
} as const;

function isKnownTrigger(
  trigger: string,
): trigger is keyof typeof TRIGGER_LABEL_KEYS {
  return Object.hasOwn(TRIGGER_LABEL_KEYS, trigger);
}

export function connectedPlatforms(
  settings: SocialAutoPostSettings,
): SocialPostPlatform[] {
  return (Object.keys(PLATFORM_KEYS) as SocialPostPlatform[]).filter(
    (platform) => settings[PLATFORM_KEYS[platform]].connected,
  );
}

export function SocialPostNow({
  settings,
}: {
  settings: SocialAutoPostSettings;
}) {
  const { t } = useTranslation(['web', 'settings']);
  const platforms = connectedPlatforms(settings);
  const [platform, setPlatform] = useState<SocialPostPlatform | null>(
    platforms[0] ?? null,
  );
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);
  const [posts, setPosts] = useState<SocialPostLog[] | null>(null);
  const [postsError, setPostsError] = useState<string | null>(null);

  const loadPosts = () => {
    void fetchSocialPosts().then((result) => {
      setPosts(result.data);
      setPostsError(
        result.data === null
          ? (result.meta.reason ??
              t('settings:socialPostNowBatch32.fetchFailed'))
          : null,
      );
    });
  };

  useEffect(loadPosts, []);

  const selected =
    platform && platforms.includes(platform) ? platform : platforms[0];

  const submit = () => {
    if (!selected) {
      return;
    }
    setPosting(true);
    void postToSocial(selected, message.trim()).then((result) => {
      setPosting(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setMessage('');
      toast.success(
        i18n.t('web:toasts.queuedForPlatform', {
          platform: PLATFORM_NAMES[selected],
        }),
      );
      loadPosts();
    });
  };

  return (
    <div className="flex flex-col gap-3" data-testid="social-post-now">
      {selected ? (
        <form
          className="border-border flex flex-col gap-3 rounded-lg border p-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <h3 className="text-sm font-semibold">
            {t('settings:socialPostNow.postNow')}
          </h3>
          {platforms.length > 1 ? (
            <Select
              label={t('settings:socialPostNow.postTo')}
              value={selected}
              onValueChange={(value) =>
                setPlatform(value as SocialPostPlatform)
              }
              options={platforms.map((id) => ({
                id,
                label: PLATFORM_NAMES[id],
              }))}
              className="max-w-56"
            />
          ) : null}
          <Textarea
            submitOnModEnter
            label={t('settings:socialPostNow.message')}
            value={message}
            maxLength={500}
            rows={3}
            onChange={(event) => setMessage(event.target.value)}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={posting || !message.trim()}
              type="submit"
            >
              <SendIcon size={14} aria-hidden className="mr-1.5" />
              {posting
                ? t('settings:socialPostNowBatch32.queuing')
                : t('settings:socialPostNowBatch32.postTo', {
                    platform: PLATFORM_NAMES[selected],
                  })}
            </Button>
          </div>
        </form>
      ) : null}

      {posts && posts.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">
            {t('settings:socialPostNow.recentPosts')}
          </h3>
          <ul
            className="divide-border divide-y text-sm"
            data-testid="social-posts"
          >
            {posts.map((post) => (
              <li key={post.id} className="flex flex-col gap-1 py-2">
                <span className="flex flex-wrap items-center gap-2">
                  <Badge variant="pill" color={STATE_BADGE[post.state].color}>
                    {t(STATE_BADGE[post.state].label)}
                  </Badge>
                  <span className="text-foreground-secondary text-xs">
                    {PLATFORM_NAMES[post.platform]} ·{' '}
                    {isKnownTrigger(post.trigger)
                      ? t(TRIGGER_LABEL_KEYS[post.trigger])
                      : post.trigger}{' '}
                    ·{' '}
                    {new Date(post.sentAt ?? post.createdAt).toLocaleString(
                      dateLocaleTag(),
                    )}
                  </span>
                </span>
                <span className="break-words whitespace-pre-wrap">
                  {post.message}
                </span>
                {post.state === 'FAILED' && post.error ? (
                  <span className="text-accent-red-strong text-xs">
                    {post.error}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : postsError ? (
        <PageError
          title={t('loadErrors.couldNotLoadRecentPosts')}
          description={postsError}
          onRetry={loadPosts}
        />
      ) : posts && selected ? (
        <PageEmpty
          title={t('empties.nothingPostedYet')}
          description={t('empties.usePostNowAboveToQueue')}
        />
      ) : null}
    </div>
  );
}
