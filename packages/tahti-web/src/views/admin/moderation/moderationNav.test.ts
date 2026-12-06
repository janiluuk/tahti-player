import { describe, expect, it } from 'vitest';

import { inboxChipSelected } from './moderationNav';

describe('inboxChipSelected', () => {
  it('keeps the default mail queue idle', () => {
    expect(inboxChipSelected('mail')).toBe('');
  });

  it('marks a queue the board picked', () => {
    expect(inboxChipSelected('support')).toBe('support');
    expect(inboxChipSelected('beta')).toBe('beta');
    expect(inboxChipSelected('themes')).toBe('themes');
  });
});
