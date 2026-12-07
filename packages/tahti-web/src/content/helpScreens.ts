export type HelpScreen = { path: string };

export const HELP_SCREENS_CAPTURED_AT = '2026-12-06';

export const HELP_SCREENS: Record<string, HelpScreen[]> = {
  'getting-around': [{ path: '/' }, { path: '/studio' }],
  'for-listeners': [{ path: '/' }, { path: '/discover' }],
  player: [{ path: '/' }],
  'favorites-playlists': [
    { path: '/library/favorites' },
    { path: '/library/playlists' },
  ],
  'comments-and-timeline': [{ path: '/discover' }],
  'shared-jam': [{ path: '/' }],
  'for-artists': [{ path: '/studio' }, { path: '/for-artists' }],
  'channel-design': [{ path: '/studio/channel' }],
  'desktop-library': [{ path: '/library/files' }],
  'uploads-and-processing': [
    { path: '/studio/upload' },
    { path: '/studio/sounds' },
  ],
  broadcast: [{ path: '/studio/broadcast' }, { path: '/studio/go-live' }],
  releasing: [{ path: '/studio/releases' }, { path: '/studio/distribution' }],
  multistream: [{ path: '/studio/broadcast' }],
  'embed-and-share': [{ path: '/studio/smartlinks' }],
  'tier-limits': [{ path: '/settings/account' }],
  earnings: [{ path: '/studio/audience' }, { path: '/studio/fans' }],
  'add-ons': [{ path: '/settings/plugin-store' }],
  governance: [{ path: '/governance' }],
  notifications: [
    { path: '/notifications' },
    { path: '/settings/notifications' },
  ],
  'admin-guide': [{ path: '/admin' }],
  'disco-widgets': [{ path: '/discover' }],
  'studio-notices': [{ path: '/studio' }],
  'account-security': [
    { path: '/settings/account' },
    { path: '/settings/security' },
  ],
  support: [{ path: '/help' }],
  discover: [{ path: '/discover' }],
  'events-and-parties': [
    { path: '/discover?tab=events' },
    { path: '/studio/schedule' },
  ],
  radio: [{ path: '/' }, { path: '/schedule' }],
  'studio-channel': [{ path: '/studio/channel' }],
  'artist-profile': [{ path: '/studio/profile' }],
  settings: [{ path: '/settings/playback' }, { path: '/settings/themes' }],
};

export function helpScreenImage(slug: string, index: number): string {
  return `/help-screens/${slug}-${index + 1}.jpg`;
}
