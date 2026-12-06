import { beforeEach, describe, expect, it } from 'vitest';

import { getMockSessionUser, setMockSessionUser } from './mock-session';
import type { AuthUser } from './types';

describe('Join listener has no channel', () => {
  beforeEach(() => {
    setMockSessionUser(null);
  });

  it('keeps a freshly joined listener without a channel slug', () => {
    setMockSessionUser({
      id: 'u-listener',
      email: 'listener@example.com',
      username: 'listener',
      displayName: 'Listener',
      role: 'LISTENER',
      membershipStatus: 'ACTIVE',
      hasChannel: false,
    } as AuthUser);
    const user = getMockSessionUser();
    expect(user?.role).toBe('LISTENER');
    expect(user?.channel).toBeUndefined();
    expect(user?.hasChannel).toBe(false);
  });
});
