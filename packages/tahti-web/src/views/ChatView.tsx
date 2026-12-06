import { Link, useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { cn, ViewShell } from '@tahti-player/ui';

import { fetchChatHistory, fetchDirectory } from '../api/client';
import type { ChannelDirectoryItem, ChatMessage } from '../api/types';
import { ChannelChatPanel } from '../components/ChannelChatPanel';
import { chatActivity, type ChatActivity } from '../lib/chatActivity';
import { chatLastReadAt, chatUnreadCount, markChatRead } from '../lib/chatRead';
import { TAHTI_SELECTS_SLUG } from '../lib/tahtiSelectsTracks';

type ChannelActivity = {
  channel: ChannelDirectoryItem;
  activity: ChatActivity;
  messages: ChatMessage[];
  unread: number;
};

function channelName(channel: ChannelDirectoryItem): string {
  return channel.displayName.trim() || channel.username;
}

function roomLabel(channel: ChannelDirectoryItem, generalRoom: string): string {
  if (channel.slug === TAHTI_SELECTS_SLUG) {
    return generalRoom;
  }
  return channelName(channel);
}

function useChatActivity(channels: ChannelDirectoryItem[] | null) {
  const [rows, setRows] = useState<ChannelActivity[] | null>(null);
  const [readVersion, setReadVersion] = useState(0);
  const refreshRead = useCallback(() => {
    setReadVersion((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!channels) {
      return;
    }
    let cancelled = false;
    void Promise.all(
      channels.map(async (channel) => {
        const messages = (await fetchChatHistory(channel.slug)).data;
        const activity = chatActivity(messages);
        return {
          channel,
          activity,
          messages,
          unread: chatUnreadCount(messages, chatLastReadAt(channel.slug)),
        };
      }),
    ).then((all) => {
      if (!cancelled) {
        setRows(
          all.sort(
            (a, b) =>
              b.activity.count - a.activity.count ||
              (b.activity.lastTs ?? 0) - (a.activity.lastTs ?? 0),
          ),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [channels, readVersion]);

  return { rows, refreshRead };
}

function ChatRoomTab({
  slug,
  label,
  active,
  unread,
  onSelect,
}: {
  slug: string;
  label: string;
  active: boolean;
  unread: number;
  onSelect: (slug: string) => void;
}) {
  const { t } = useTranslation('web');
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      data-testid={`chat-room-tab-${slug}`}
      data-unread={unread > 0 ? unread : undefined}
      onClick={() => onSelect(slug)}
      className={cn(
        'inline-flex max-w-[12rem] shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors',
        active
          ? 'bg-primary text-primary-foreground'
          : 'text-foreground-secondary hover:bg-foreground/5 hover:text-foreground',
      )}
    >
      <span className="truncate font-medium">{label}</span>
      {unread > 0 && !active ? (
        <span
          className="bg-foreground/15 text-foreground-secondary min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-semibold tabular-nums"
          aria-label={t('chatView.unreadMessages', { count: unread })}
        >
          {unread > 99 ? '99+' : unread}
        </span>
      ) : null}
    </button>
  );
}

export function ChatView({ slug }: { slug: string }) {
  const { t } = useTranslation(['web', 'listen']);
  const navigate = useNavigate();
  const [channels, setChannels] = useState<ChannelDirectoryItem[] | null>(null);
  const { rows, refreshRead } = useChatActivity(channels);

  useEffect(() => {
    let cancelled = false;
    void fetchDirectory().then(({ data }) => {
      if (!cancelled) {
        setChannels(data.items);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    markChatRead(slug);
    refreshRead();
    return () => {
      markChatRead(slug);
    };
  }, [slug, refreshRead]);

  const selectsChannel = useMemo(() => {
    const fromDirectory = channels?.find(
      (channel) => channel.slug === TAHTI_SELECTS_SLUG,
    );
    return (
      fromDirectory ?? {
        slug: TAHTI_SELECTS_SLUG,
        username: TAHTI_SELECTS_SLUG,
        displayName: t('chatView.generalRoom'),
        avatarUrl: null,
        genres: [],
      }
    );
  }, [channels, t]);

  const otherActive = useMemo(() => {
    if (!rows) {
      return [];
    }
    return rows.filter(
      (row) =>
        row.channel.slug !== TAHTI_SELECTS_SLUG &&
        (row.activity.count > 0 || row.channel.slug === slug),
    );
  }, [rows, slug]);

  const selectsUnread =
    rows?.find((row) => row.channel.slug === TAHTI_SELECTS_SLUG)?.unread ?? 0;

  const generalRoom = t('chatView.generalRoom');
  const activeLabel =
    slug === TAHTI_SELECTS_SLUG
      ? generalRoom
      : channels?.find((channel) => channel.slug === slug)
        ? roomLabel(
            channels.find((channel) => channel.slug === slug)!,
            generalRoom,
          )
        : slug;

  const openRoom = (next: string) => {
    markChatRead(slug);
    refreshRead();
    void navigate({ to: '/chat/$slug', params: { slug: next } });
  };

  return (
    <ViewShell
      title={t('chatView.communityChat')}
      subtitle={activeLabel}
      classes={{
        root: 'px-0 pt-0 h-full min-h-0',
        content: 'gap-3 min-h-0 flex-1',
        scrollableArea: 'min-h-0 flex-1',
      }}
      actions={
        slug !== TAHTI_SELECTS_SLUG ? (
          <Link
            to="/channel/$slug"
            params={{ slug }}
            className="text-foreground-secondary text-sm underline-offset-2 hover:underline"
          >
            {t('actions.openChannel')}
          </Link>
        ) : null
      }
    >
      <div
        role="tablist"
        aria-label={t('chatView.activeRooms')}
        data-testid="chat-room-tabs"
        className="flex min-w-0 flex-wrap items-center gap-1.5"
      >
        <ChatRoomTab
          slug={TAHTI_SELECTS_SLUG}
          label={roomLabel(selectsChannel, generalRoom)}
          active={slug === TAHTI_SELECTS_SLUG}
          unread={selectsUnread}
          onSelect={openRoom}
        />
        {otherActive.map(({ channel, unread }) => (
          <ChatRoomTab
            key={channel.slug}
            slug={channel.slug}
            label={roomLabel(channel, generalRoom)}
            active={slug === channel.slug}
            unread={unread}
            onSelect={openRoom}
          />
        ))}
      </div>
      <div
        className="flex min-h-[min(70dvh,40rem)] flex-1 flex-col"
        data-testid="chat-room-panel"
      >
        <ChannelChatPanel key={slug} slug={slug} rail />
      </div>
    </ViewShell>
  );
}
