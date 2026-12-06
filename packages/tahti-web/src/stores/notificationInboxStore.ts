import { createElement } from 'react';
import { create } from 'zustand';

import { MediaArtwork, showNotificationToast, toast } from '@tahti-player/ui';

import {
  dismissNotification,
  fetchNotifications,
  markAllNotificationsRead,
  removeNotification,
  type TahtiNotification,
} from '../api/notifications';
import {
  notificationCoverSeed,
  notificationShowsCover,
} from '../lib/notificationCover';

const POLL_MS = 20_000;

type NotificationInboxState = {
  items: TahtiNotification[];
  unreadCount: number;
  hasMore: boolean;
  loadingOlder: boolean;
  lastInboxError: string | null;

  loaded: boolean;
  load: (opts?: { toastNew?: boolean }) => Promise<void>;
  loadOlder: () => Promise<void>;
  acknowledge: (id: string) => Promise<void>;
  discard: (id: string) => Promise<void>;
  markNonStickyRead: () => Promise<void>;
  reset: () => void;
};

let seenIds = new Set<string>();
let initialLoadDone = false;
let pollTimer: number | null = null;

function presentToast(
  notification: TahtiNotification,
  onAcknowledge: (id: string) => void,
) {
  showNotificationToast(notification.title, {
    id: notification.id,
    description: notification.body ?? undefined,
    sticky: notification.sticky,
    actionLabel: notification.sticky ? 'Acknowledge' : undefined,
    onAction: notification.sticky
      ? () => void onAcknowledge(notification.id)
      : undefined,
    icon: notificationShowsCover(notification)
      ? createElement(MediaArtwork, {
          src: notification.imageUrl,
          seed: notificationCoverSeed(notification),
          size: 'sm',
          alt: '',
          queueOverlay: false,
        })
      : undefined,
  });
}

export const useNotificationInboxStore = create<NotificationInboxState>(
  (set, get) => ({
    items: [],
    unreadCount: 0,
    hasMore: false,
    loadingOlder: false,
    lastInboxError: null,
    loaded: false,

    load: async (opts) => {
      const toastNew = opts?.toastNew ?? true;
      const result = await fetchNotifications();
      if (result.meta.source === 'api' && result.meta.reason) {
        set({ lastInboxError: result.meta.reason });
        return;
      }
      const previousSeen = seenIds;
      const nextSeen = new Set(result.data.map((item) => item.id));
      const unread = result.data.filter((item) => !item.readAt);

      if (!initialLoadDone) {
        initialLoadDone = true;
      } else if (toastNew) {
        for (const notification of unread.filter((item) => !item.sticky)) {
          if (!previousSeen.has(notification.id)) {
            presentToast(notification, (id) => void get().acknowledge(id));
          }
        }
      }

      seenIds = nextSeen;
      const latestIds = new Set(result.data.map((item) => item.id));
      const oldestLatest = result.data.at(-1)?.createdAt;
      const olderKept = oldestLatest
        ? get().items.filter(
            (item) => !latestIds.has(item.id) && item.createdAt < oldestLatest,
          )
        : [];
      set({
        items: [...result.data, ...olderKept],
        unreadCount: result.unreadCount,
        hasMore: olderKept.length > 0 ? get().hasMore : result.hasMore,
        lastInboxError: null,
        loaded: true,
      });
    },

    loadOlder: async () => {
      const oldest = get().items.at(-1);
      if (!oldest || get().loadingOlder) {
        return;
      }
      set({ loadingOlder: true });
      const result = await fetchNotifications(oldest.id);
      if (result.meta.source === 'api' && result.meta.reason) {
        set({ loadingOlder: false, lastInboxError: result.meta.reason });
        return;
      }
      const known = new Set(get().items.map((item) => item.id));
      set((state) => ({
        items: [
          ...state.items,
          ...result.data.filter((item) => !known.has(item.id)),
        ],
        hasMore: result.hasMore,
        loadingOlder: false,
        lastInboxError: null,
      }));
    },

    acknowledge: async (id) => {
      await dismissNotification(id);
      toast.dismiss(id);
      const readAt = new Date().toISOString();
      set((state) => ({
        items: state.items.map((item) =>
          item.id === id ? { ...item, readAt } : item,
        ),
        unreadCount: state.items.some((item) => item.id === id && !item.readAt)
          ? Math.max(0, state.unreadCount - 1)
          : state.unreadCount,
      }));
    },

    discard: async (id) => {
      const item = get().items.find((entry) => entry.id === id);
      if (item?.sticky && !item.readAt) {
        await dismissNotification(id);
      }
      await removeNotification(id);
      toast.dismiss(id);
      set((state) => {
        const wasUnread = state.items.some(
          (entry) => entry.id === id && !entry.readAt,
        );
        return {
          items: state.items.filter((entry) => entry.id !== id),
          unreadCount: wasUnread
            ? Math.max(0, state.unreadCount - 1)
            : state.unreadCount,
        };
      });
    },

    markNonStickyRead: async () => {
      const hasUnstickyUnread = get().items.some(
        (item) => !item.readAt && !item.sticky,
      );
      if (!hasUnstickyUnread) {
        return;
      }
      const readAt = new Date().toISOString();
      set((state) => ({
        items: state.items.map((item) =>
          item.sticky || item.readAt ? item : { ...item, readAt },
        ),
        unreadCount: state.items.filter((item) => item.sticky && !item.readAt)
          .length,
      }));
      await markAllNotificationsRead();
    },

    reset: () => {
      seenIds = new Set();
      initialLoadDone = false;
      toast.dismiss();
      set({
        items: [],
        unreadCount: 0,
        hasMore: false,
        loadingOlder: false,
        lastInboxError: null,
        loaded: false,
      });
    },
  }),
);

export function startNotificationInboxPolling(): () => void {
  void useNotificationInboxStore.getState().load();
  if (pollTimer != null) {
    window.clearInterval(pollTimer);
  }
  const tick = () => {
    if (document.visibilityState === 'visible') {
      void useNotificationInboxStore.getState().load();
    }
  };
  pollTimer = window.setInterval(tick, POLL_MS);
  const onVisibility = () => {
    if (document.visibilityState === 'visible') {
      tick();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    if (pollTimer != null) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  };
}
