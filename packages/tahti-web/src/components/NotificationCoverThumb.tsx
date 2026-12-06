import { MediaArtwork } from '@tahti-player/ui';

import type { TahtiNotification } from '../api/notifications';
import { cn } from '../lib/cn';
import {
  notificationCoverSeed,
  notificationShowsCover,
} from '../lib/notificationCover';

export function NotificationCoverThumb({
  notification,
  size = 'sm',
  className,
}: {
  notification: TahtiNotification;
  size?: 'sm' | 'thumb';
  className?: string;
}) {
  if (!notificationShowsCover(notification)) {
    return null;
  }
  return (
    <div
      className={cn('shrink-0 overflow-hidden rounded-md', className)}
      data-testid="notification-cover-thumb"
    >
      <MediaArtwork
        src={notification.imageUrl}
        seed={notificationCoverSeed(notification)}
        size={size}
        alt=""
        queueOverlay={false}
      />
    </div>
  );
}
