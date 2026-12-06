import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchUsernameAvailability } from '../api/username-available';
import { signupIdentityFromEmail } from './signupIdentityFromEmail';

vi.mock('../api/username-available', () => ({
  fetchUsernameAvailability: vi.fn(),
}));

describe('signupIdentityFromEmail', () => {
  beforeEach(() => {
    vi.mocked(fetchUsernameAvailability).mockReset();
  });

  it('uses the email local part as handle and title-cases the display name', async () => {
    vi.mocked(fetchUsernameAvailability).mockResolvedValue({ available: true });
    await expect(
      signupIdentityFromEmail('nova.beats@example.com'),
    ).resolves.toEqual({
      username: 'nova-beats',
      displayName: 'Nova Beats',
    });
  });

  it('falls back when the local part is unusable and picks a free suffix', async () => {
    vi.mocked(fetchUsernameAvailability).mockImplementation(async (username) =>
      username === 'listener' || username === 'listener-2'
        ? { available: false }
        : { available: true },
    );
    await expect(signupIdentityFromEmail('!!!@example.com')).resolves.toEqual({
      username: 'listener-3',
      displayName: 'Listener',
    });
  });
});
