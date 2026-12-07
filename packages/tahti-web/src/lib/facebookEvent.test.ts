import { describe, expect, it } from 'vitest';

import { facebookEventUrl } from './facebookEvent';

describe('facebookEventUrl', () => {
  it('normalises Facebook event links and ignores everything else', () => {
    expect(
      facebookEventUrl(
        'https://m.facebook.com/events/1234567890123/?ref=share',
      ),
    ).toBe('https://www.facebook.com/events/1234567890123/');
    expect(
      facebookEventUrl('https://www.facebook.com/groups/42/events/9876543210/'),
    ).toBe('https://www.facebook.com/events/9876543210/');
    expect(
      facebookEventUrl('https://www.facebook.com/kaikuhelsinki'),
    ).toBeNull();
    expect(
      facebookEventUrl('https://evil.example/events/1234567890'),
    ).toBeNull();
    expect(facebookEventUrl('not a url')).toBeNull();
    expect(facebookEventUrl(null)).toBeNull();
  });
});
