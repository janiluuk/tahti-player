import { describe, expect, it } from 'vitest';

import {
  CHANNEL_RADIO_TABS,
  channelLandingRedirect,
  channelRadioPath,
  isChannelRadioTab,
} from './channelSections';

describe('channelSections', () => {
  describe('isChannelRadioTab', () => {
    it('accepts valid radio tabs and rejects others', () => {
      for (const tab of CHANNEL_RADIO_TABS) {
        expect(isChannelRadioTab(tab)).toBe(true);
      }
      expect(isChannelRadioTab('rotation')).toBe(false);
      expect(isChannelRadioTab(null)).toBe(false);
      expect(isChannelRadioTab(42)).toBe(false);
    });
  });

  describe('channelLandingRedirect', () => {
    it('defaults to design when no params are provided', () => {
      expect(channelLandingRedirect({})).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'design' },
        search: {},
        replace: true,
      });
    });

    it('maps legacy tab values to their new destinations', () => {
      expect(channelLandingRedirect({ tab: 'profile' })).toEqual({
        to: '/studio/profile/$section',
        params: { section: 'branding' },
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'announcements' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'settings' },
        search: {},
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'rotation' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'settings' },
        search: {},
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'green-room' })).toEqual({
        to: '/studio/go-live',
        search: { step: 'green-room' },
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'multicast' })).toEqual({
        to: '/studio/go-live',
        search: { step: 'destinations' },
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'selects' })).toEqual({
        to: '/admin/tahti-selects',
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'pinned' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'radio' },
        search: { tab: 'pinned' },
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'stream' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'radio' },
        search: {},
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'tahti-radio' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'radio' },
        search: {},
        replace: true,
      });
      expect(channelLandingRedirect({ tab: 'unknown' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'design' },
        search: {},
        replace: true,
      });
    });

    it('maps radio query params and hash fallbacks', () => {
      expect(channelLandingRedirect({ radio: 'rotation' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'settings' },
        search: {},
        replace: true,
      });
      expect(channelLandingRedirect({ radio: 'multicast' })).toEqual({
        to: '/studio/go-live',
        search: { step: 'destinations' },
        replace: true,
      });
      expect(channelLandingRedirect({ radio: 'pinned' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'radio' },
        search: { tab: 'pinned' },
        replace: true,
      });
      expect(channelLandingRedirect({ radio: 'other' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'radio' },
        search: {},
        replace: true,
      });
      expect(channelLandingRedirect({ hash: 'radio' })).toEqual({
        to: '/studio/channel/$section',
        params: { section: 'radio' },
        search: {},
        replace: true,
      });
      expect(channelLandingRedirect({ hash: 'green-room' })).toEqual({
        to: '/studio/go-live',
        search: { step: 'green-room' },
        replace: true,
      });
    });
  });

  describe('channelRadioPath', () => {
    it('omits query string for stream and includes it for pinned', () => {
      expect(channelRadioPath()).toBe('/studio/channel/radio');
      expect(channelRadioPath('stream')).toBe('/studio/channel/radio');
      expect(channelRadioPath('pinned')).toBe(
        '/studio/channel/radio?tab=pinned',
      );
    });
  });
});
