/** A page a help article is about. `section` is the index of the article
 * section the screenshot sits in. */
export type HelpScreen = { path: string; section: number };

export const HELP_SCREENS_CAPTURED_AT = '2026-12-06';

export const HELP_SCREENS: Record<string, HelpScreen[]> = {
  'getting-around': [
    { path: '/', section: 1 },
    { path: '/studio', section: 2 },
  ],
  'for-listeners': [
    { path: '/', section: 0 },
    { path: '/discover', section: 0 },
  ],
  player: [{ path: '/', section: 0 }],
  'favorites-playlists': [
    { path: '/library/favorites', section: 0 },
    { path: '/library/playlists', section: 1 },
  ],
  'comments-and-timeline': [{ path: '/discover', section: 0 }],
  'shared-jam': [{ path: '/', section: 0 }],
  'for-artists': [
    { path: '/studio', section: 3 },
    { path: '/for-artists', section: 0 },
  ],
  'channel-design': [{ path: '/studio/channel', section: 0 }],
  'desktop-library': [{ path: '/library/files', section: 0 }],
  'uploads-and-processing': [
    { path: '/studio/upload', section: 0 },
    { path: '/studio/sounds', section: 1 },
  ],
  broadcast: [
    { path: '/studio/broadcast', section: 0 },
    { path: '/studio/go-live', section: 3 },
  ],
  releasing: [
    { path: '/studio/releases', section: 1 },
    { path: '/studio/distribution', section: 0 },
  ],
  multistream: [{ path: '/studio/broadcast', section: 0 }],
  'embed-and-share': [{ path: '/studio/smartlinks', section: 0 }],
  'tier-limits': [{ path: '/settings/account', section: 0 }],
  earnings: [
    { path: '/studio/audience', section: 0 },
    { path: '/studio/fans', section: 0 },
  ],
  'add-ons': [{ path: '/settings/plugin-store', section: 0 }],
  governance: [{ path: '/governance', section: 0 }],
  notifications: [
    { path: '/notifications', section: 0 },
    { path: '/settings/notifications', section: 0 },
  ],
  'admin-guide': [{ path: '/admin', section: 0 }],
  'disco-widgets': [{ path: '/discover', section: 0 }],
  'studio-notices': [{ path: '/studio', section: 1 }],
  'account-security': [
    { path: '/settings/account', section: 0 },
    { path: '/settings/security', section: 1 },
  ],
  support: [{ path: '/help', section: 0 }],
  discover: [{ path: '/discover', section: 0 }],
  'events-and-parties': [
    { path: '/discover?tab=events', section: 0 },
    { path: '/studio/schedule', section: 2 },
  ],
  radio: [
    { path: '/', section: 0 },
    { path: '/schedule', section: 1 },
  ],
  'studio-channel': [{ path: '/studio/channel', section: 0 }],
  'artist-profile': [{ path: '/studio/profile', section: 0 }],
  'mastering-and-audit': [{ path: '/studio/sounds', section: 0 }],
  'importing-music': [
    { path: '/studio/upload', section: 0 },
    { path: '/settings/plugin-store?category=import', section: 1 },
  ],
  settings: [
    { path: '/settings/playback', section: 1 },
    { path: '/settings/themes', section: 1 },
  ],
};

export function helpScreenImage(slug: string, index: number): string {
  return `/help-screens/${slug}-${index + 1}.jpg`;
}

export function helpScreensForSection(
  slug: string,
  section: number,
): Array<HelpScreen & { index: number }> {
  return (HELP_SCREENS[slug] ?? [])
    .map((screen, index) => ({ ...screen, index }))
    .filter((screen) => screen.section === section);
}
