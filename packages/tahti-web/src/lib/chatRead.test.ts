import { afterEach, describe, expect, it } from 'vitest';

import { chatLastReadAt, chatUnreadCount, markChatRead } from './chatRead';

describe('chatRead', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('stores and returns last-read times per slug', () => {
    expect(chatLastReadAt('tahti-selects')).toBe(0);
    markChatRead('tahti-selects', 1_000);
    expect(chatLastReadAt('tahti-selects')).toBe(1_000);
    markChatRead('tahti-selects', 500);
    expect(chatLastReadAt('tahti-selects')).toBe(1_000);
  });

  it('counts messages newer than last read', () => {
    expect(
      chatUnreadCount(
        [{ ts: 100, system: true }, { ts: 200 }, { ts: 300 }, { ts: 50 }],
        150,
      ),
    ).toBe(2);
  });
});
