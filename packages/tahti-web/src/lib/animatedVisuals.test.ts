import { describe, expect, it } from 'vitest';

import { toAnimatedVisuals } from '../stores/playbackPrefsStore';
import { isLowBattery } from './animatedVisuals';

describe('animated visuals', () => {
  it('counts a battery as low only when it is not charging', () => {
    expect(isLowBattery({ charging: false, level: 0.15 })).toBe(true);
    expect(isLowBattery({ charging: false, level: 0.2 })).toBe(true);
    expect(isLowBattery({ charging: true, level: 0.05 })).toBe(false);
    expect(isLowBattery({ charging: false, level: 0.5 })).toBe(false);
  });

  it('falls back to While music plays for an unknown saved value', () => {
    expect(toAnimatedVisuals('off')).toBe('off');
    expect(toAnimatedVisuals('always')).toBe('always');
    expect(toAnimatedVisuals('sometimes')).toBe('playing');
    expect(toAnimatedVisuals(undefined)).toBe('playing');
  });
});
