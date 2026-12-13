import { describe, expect, it } from 'vitest';

import {
  ADMIN_RADIO_TABS,
  adminRadioTabFromSearch,
  isAdminRadioTabId,
} from './adminRadioTabs';

describe('adminRadioTabs', () => {
  it('lists Feature · Playlist · Shows · Presets · Opt-outs · History · AI DJ', () => {
    expect(ADMIN_RADIO_TABS).toEqual([
      'feature',
      'playlist',
      'shows',
      'presets',
      'opt-outs',
      'history',
      'ai-dj',
    ]);
  });

  it('defaults unknown search to feature', () => {
    expect(adminRadioTabFromSearch(undefined)).toBe('feature');
    expect(adminRadioTabFromSearch('playlist')).toBe('playlist');
    expect(adminRadioTabFromSearch('presets')).toBe('presets');
    expect(isAdminRadioTabId('opt-outs')).toBe(true);
    expect(isAdminRadioTabId('multicast')).toBe(false);
  });
});
