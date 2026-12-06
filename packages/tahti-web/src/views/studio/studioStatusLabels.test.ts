import { describe, expect, it } from 'vitest';

import { episodeStatusLabel, stemStatusLabel } from './studioStatusLabels';

describe('studio status labels', () => {
  it('names stem and episode states and passes unknown ones through', () => {
    expect(stemStatusLabel('ERROR')).toBe('Failed');
    expect(episodeStatusLabel('PENDING_APPROVAL')).toBe('Waiting for approval');
    expect(stemStatusLabel('NEW')).toBe('NEW');
  });
});
