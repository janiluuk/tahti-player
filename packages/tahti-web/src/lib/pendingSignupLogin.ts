const KEY = 'tahti.pendingSignupLogin';

export type PendingSignupLogin = {
  email: string;
  password: string;
};

export function persistPendingSignupLogin(account: PendingSignupLogin): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(account));
  } catch {
    /* private mode */
  }
}

export function readPendingSignupLogin(): PendingSignupLogin | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<PendingSignupLogin>;
    if (
      typeof parsed.email === 'string' &&
      parsed.email.trim() &&
      typeof parsed.password === 'string' &&
      parsed.password
    ) {
      return { email: parsed.email.trim(), password: parsed.password };
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function clearPendingSignupLogin(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
