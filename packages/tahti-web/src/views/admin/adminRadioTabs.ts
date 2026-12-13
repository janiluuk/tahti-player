/** Admin → Radio page sections (Feature · Playlist · Shows · Stations · Opt-outs · History · AI DJ); `presets` stays the URL id. */
export const ADMIN_RADIO_TABS = [
  'feature',
  'playlist',
  'shows',
  'presets',
  'opt-outs',
  'history',
  'ai-dj',
] as const;

export type AdminRadioTabId = (typeof ADMIN_RADIO_TABS)[number];

export function isAdminRadioTabId(
  value: string | undefined,
): value is AdminRadioTabId {
  return Boolean(
    value && (ADMIN_RADIO_TABS as readonly string[]).includes(value),
  );
}

export function adminRadioTabFromSearch(
  tab: string | undefined,
): AdminRadioTabId {
  return isAdminRadioTabId(tab) ? tab : 'feature';
}
