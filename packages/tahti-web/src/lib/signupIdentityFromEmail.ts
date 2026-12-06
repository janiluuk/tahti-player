import { fetchUsernameAvailability } from '../api/username-available';
import { handleFromName } from './handleFromName';

const USERNAME_MAX = 32;

function titleCaseHandle(handle: string): string {
  return handle
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
    .slice(0, 64);
}

function baseHandleFromEmail(email: string): string {
  const local = email.split('@')[0]?.trim() ?? '';
  const handle = handleFromName(local);
  return handle.length >= 2 ? handle : 'listener';
}

async function firstFreeUsername(base: string): Promise<string> {
  const initial = await fetchUsernameAvailability(base);
  if (initial?.available) {
    return base;
  }
  const suggestion = initial?.suggestions?.find(
    (value) => value.length >= 2 && value.length <= USERNAME_MAX,
  );
  if (suggestion) {
    const suggested = await fetchUsernameAvailability(suggestion);
    if (suggested?.available) {
      return suggestion;
    }
  }
  for (let n = 2; n <= 99; n += 1) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, USERNAME_MAX - suffix.length)}${suffix}`;
    const check = await fetchUsernameAvailability(candidate);
    if (check?.available) {
      return candidate;
    }
  }
  const random = Math.random().toString(36).slice(2, 8);
  const suffix = `-${random}`;
  return `${base.slice(0, USERNAME_MAX - suffix.length)}${suffix}`;
}

/** Username + display name for a Join that only collects email and password. */
export async function signupIdentityFromEmail(email: string): Promise<{
  username: string;
  displayName: string;
}> {
  const base = baseHandleFromEmail(email);
  const username = await firstFreeUsername(base);
  return {
    username,
    displayName: titleCaseHandle(base) || username,
  };
}
