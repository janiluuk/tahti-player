const STORAGE_KEY = 'tahti.pendingArtistKind';

export type ArtistKind = 'SINGLE' | 'COLLECTIVE';

export function persistPendingArtistKind(kind: ArtistKind): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, kind);
  } catch {
    // Private mode / quota — onboarding will fall back to the profile default.
  }
}

export function takePendingArtistKind(): ArtistKind | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    if (value === 'SINGLE' || value === 'COLLECTIVE') {
      return value;
    }
  } catch {
    // ignore
  }
  return null;
}

const LISTENER_SIGNUP_KEY = 'tahti.signedUpAsListener';

type SignupAccount = { email?: string | null; username?: string | null };

const normalized = (value: string | null | undefined) =>
  value?.trim().toLowerCase() || null;

/** Remembers that the account registering with this email and username
 * chose Listener. Kept in localStorage because the first sign-in usually
 * happens after the verification link, often in a new tab. */
export function persistListenerSignup(account: SignupAccount): void {
  try {
    localStorage.setItem(
      LISTENER_SIGNUP_KEY,
      JSON.stringify({
        email: normalized(account.email),
        username: normalized(account.username),
      }),
    );
  } catch {
    return;
  }
}

/** True once, for the account that registered as a Listener in this
 * browser. Another account signing in here leaves the flag for its owner. */
export function takeListenerSignup(account: SignupAccount): boolean {
  try {
    const raw = localStorage.getItem(LISTENER_SIGNUP_KEY);
    if (!raw) {
      return false;
    }
    const stored = parseSignup(raw);
    if (!stored) {
      localStorage.removeItem(LISTENER_SIGNUP_KEY);
      return false;
    }
    const username = normalized(account.username);
    const email = normalized(account.email);
    const matches =
      (username !== null && username === stored.username) ||
      (email !== null && email === stored.email);
    if (matches) {
      localStorage.removeItem(LISTENER_SIGNUP_KEY);
    }
    return matches;
  } catch {
    return false;
  }
}

function parseSignup(
  raw: string,
): { email: string | null; username: string | null } | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    const { email, username } = parsed as Record<string, unknown>;
    return {
      email: typeof email === 'string' ? email : null,
      username: typeof username === 'string' ? username : null,
    };
  } catch {
    return null;
  }
}
