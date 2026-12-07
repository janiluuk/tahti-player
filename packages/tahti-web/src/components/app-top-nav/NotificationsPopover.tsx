import { useRouter } from '@tanstack/react-router';
import { XIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, ButtonLink } from '@tahti-player/ui';

import { cn } from '../../lib/cn';
import { inAppPath, isPlainLeftClick } from '../../lib/inAppPath';
import { ListingDate } from '../ListingDate';
import { NotificationCoverThumb } from '../NotificationCoverThumb';
import {
  mentionsYourChannel,
  NotificationChannelText,
  useOwnChannelSlug,
} from '../notifications/NotificationChannelText';
import { PageEmpty, PageError } from '../PageStates';
import { NotificationEventInvites } from './NotificationEventInvites';
import { type TopNavState } from './useTopNavState';

/** Same-origin / Tahti-host notification URLs go through the router so
 * following them does not reload the document and stop playback. */
function NotificationLink({
  url,
  onNavigate,
  overlayLabel,
  children,
}: {
  url: string;
  onNavigate: () => void;
  overlayLabel?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const appPath =
    typeof window === 'undefined'
      ? null
      : inAppPath(url, window.location.origin);
  return (
    <a
      href={appPath ?? url}
      aria-label={overlayLabel}
      className={
        overlayLabel ? 'absolute inset-0 rounded-md' : 'block hover:underline'
      }
      onClick={(event) => {
        onNavigate();
        if (!appPath || event.defaultPrevented || !isPlainLeftClick(event)) {
          return;
        }
        event.preventDefault();
        router.history.push(appPath);
      }}
    >
      {children}
    </a>
  );
}

/** The notifications quick view; the account menu's Notifications item
 * opens it. */
export function NotificationsPopover({ nav }: { nav: TopNavState }) {
  const { t } = useTranslation('web');
  const ownChannelSlug = useOwnChannelSlug();
  const {
    notificationsOpen,
    setNotificationsOpen,
    notifications,
    acknowledgeNotification,
    discardNotification,
    hasOlderNotifications,
    loadingOlderNotifications,
    loadOlderNotifications,
    notificationsError,
    loadNotifications,
  } = nav;

  return (
    <div className="relative">
      {notificationsOpen ? (
        <div
          className="border-border bg-background absolute top-[calc(100%+6px)] right-0 z-40 w-72 rounded-lg border p-2 shadow-lg"
          role="region"
          aria-labelledby="notifications-popover-title"
        >
          <div className="flex items-center justify-between gap-2 px-2 py-1">
            <span
              id="notifications-popover-title"
              className="text-sm font-semibold"
            >
              {t('notificationsPopover.title')}
            </span>
            <ButtonLink
              to="/notifications"
              size="xs"
              variant="text"
              onClick={() => setNotificationsOpen(false)}
            >
              {t('notificationsPopover.seeAll')}
            </ButtonLink>
          </div>
          {notificationsError && notifications.length > 0 ? (
            <div
              role="alert"
              className="text-accent-red-strong flex items-center justify-between gap-2 px-2 py-1 text-xs"
            >
              <span>{t('notificationsPopover.refreshError')}</span>
              <Button
                size="xs"
                variant="text"
                onClick={() => void loadNotifications()}
              >
                {t('actions.tryAgain')}
              </Button>
            </div>
          ) : null}
          {notificationsError && notifications.length === 0 ? (
            <PageError
              title={t('notificationsPopover.loadError')}
              description={notificationsError}
              onRetry={() => void loadNotifications()}
            />
          ) : notifications.length === 0 ? (
            <PageEmpty
              title={t('notificationsPopover.empty')}
              className="py-3"
            />
          ) : null}
          {notifications.some(
            (notification) => notification.type === 'EVENT_TAGGED',
          ) ? (
            <NotificationEventInvites />
          ) : null}
          {notifications.length === 0 ? null : (
            <ul className="tahti-hide-scrollbar flex max-h-80 flex-col gap-1 overflow-y-auto">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className={cn(
                    'rounded-md px-2 py-2 text-xs',
                    notification.readAt
                      ? 'text-foreground-secondary'
                      : 'bg-accent-cyan/10',
                  )}
                >
                  <div className="flex items-start gap-2">
                    <NotificationCoverThumb notification={notification} />
                    <div className="relative min-w-0 flex-1">
                      {notification.readAt ? null : (
                        <span className="sr-only">
                          {t('notificationsPopover.unread')}{' '}
                        </span>
                      )}
                      {notification.sticky && !notification.readAt ? (
                        <Badge variant="pill" color="yellow" className="mb-1">
                          {t('notificationsPopover.needsAcknowledgement')}
                        </Badge>
                      ) : null}
                      {notification.url &&
                      mentionsYourChannel(notification, ownChannelSlug) ? (
                        <>
                          <NotificationLink
                            url={notification.url}
                            overlayLabel={notification.title}
                            onNavigate={() => {
                              if (
                                !notification.readAt &&
                                !notification.sticky
                              ) {
                                void acknowledgeNotification(notification.id);
                              }
                            }}
                          />
                          <span className="font-semibold">
                            <NotificationChannelText
                              text={notification.title}
                            />
                          </span>
                          {notification.body ? (
                            <span className="mt-0.5 block">
                              <NotificationChannelText
                                text={notification.body}
                              />
                            </span>
                          ) : null}
                        </>
                      ) : notification.url ? (
                        <NotificationLink
                          url={notification.url}
                          onNavigate={() => {
                            if (!notification.readAt && !notification.sticky) {
                              void acknowledgeNotification(notification.id);
                            }
                          }}
                        >
                          <span className="font-semibold">
                            {notification.title}
                          </span>
                          {notification.body ? (
                            <span className="mt-0.5 block">
                              {notification.body}
                            </span>
                          ) : null}
                        </NotificationLink>
                      ) : (
                        <>
                          <span className="font-semibold">
                            <NotificationChannelText
                              text={notification.title}
                            />
                          </span>
                          {notification.body ? (
                            <span className="mt-0.5 block">
                              <NotificationChannelText
                                text={notification.body}
                              />
                            </span>
                          ) : null}
                        </>
                      )}
                      <ListingDate
                        value={notification.createdAt}
                        className="text-foreground-secondary mt-1"
                      />
                    </div>
                    <div className="flex shrink-0 items-start gap-1">
                      {notification.sticky && !notification.readAt ? (
                        <Button
                          size="xs"
                          variant="secondary"
                          onClick={() =>
                            void acknowledgeNotification(notification.id)
                          }
                        >
                          {t('notificationsPopover.acknowledge')}
                        </Button>
                      ) : null}
                      <Button
                        size="icon-sm"
                        variant="text"
                        className="size-6"
                        aria-label={t('notificationsPopover.discardAria', {
                          title: notification.title,
                        })}
                        onClick={() =>
                          void discardNotification(notification.id)
                        }
                      >
                        <XIcon size={14} aria-hidden />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
              {hasOlderNotifications ? (
                <li>
                  <Button
                    size="xs"
                    variant="text"
                    className="w-full"
                    disabled={loadingOlderNotifications}
                    onClick={() => void loadOlderNotifications()}
                  >
                    {loadingOlderNotifications
                      ? t('notificationsPopover.loading')
                      : t('notificationsPopover.showOlder')}
                  </Button>
                </li>
              ) : null}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
