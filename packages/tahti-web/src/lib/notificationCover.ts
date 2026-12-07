import type { TahtiNotification } from '../api/notifications';

const COVER_NOTIFICATION_TYPES = new Set([
  'NEW_TRACK',
  'NEW_LIKE',
  'NEW_REPOST',
  'TRACK_SHARED',
  'PLAYLIST_TRACK_ADDED',
  'STREAMING_COPY_READY',
  'TRACK_EDITED_BY_BOARD',
  'RADIO_SUBMISSION_REJECTED',
  'RADIO_SUBMISSION_ACCEPTED',
  'TAHTI_SELECTS_PICK',
  'NEW_RELEASE',
  'LISTENING_PARTY_SCHEDULED',
  'LISTENING_PARTY_STARTING',
  'LISTENING_PARTY_CHANGED',
]);

const TRACK_PATH = /^\/t\/([^/?#]+)/;
const RELEASE_PATH = /^\/r\/([^/?#]+)/;
const STUDIO_SOUND_PATH = /^\/studio\/sounds\/([^/?#]+)/;
const DASHBOARD_SOUND_PATH = /^\/dashboard\/sound\/([^/?#]+)/;

export function notificationShowsCover(
  notification: TahtiNotification,
): boolean {
  if (notification.imageUrl != null && notification.imageUrl !== '') {
    return true;
  }
  return COVER_NOTIFICATION_TYPES.has(notification.type);
}

export function notificationCoverSeed(notification: TahtiNotification): string {
  const path = notification.url?.split('?')[0] ?? '';
  for (const pattern of [
    TRACK_PATH,
    RELEASE_PATH,
    STUDIO_SOUND_PATH,
    DASHBOARD_SOUND_PATH,
  ]) {
    const match = path.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return notification.id;
}
