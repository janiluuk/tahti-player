export const SOULSEEK_ADDON_ID = 'soulseek';

export const SOULSEEK_DEFAULT_LISTEN_PORT = 2234;

const MAX_USERNAME_CHARS = 30;
const MIN_LISTEN_PORT = 1024;
const MAX_LISTEN_PORT = 65535;

export type SoulseekFieldError = 'usernameRequired' | 'usernameTooLong';

export function validateSoulseekUsername(
  value: string,
): SoulseekFieldError | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'usernameRequired';
  }
  if ([...trimmed].length > MAX_USERNAME_CHARS) {
    return 'usernameTooLong';
  }
  return null;
}

export function parseSoulseekListenPort(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }
  const port = Number(value.trim());
  return port >= MIN_LISTEN_PORT && port <= MAX_LISTEN_PORT ? port : null;
}

export type SoulseekTestErrorKey =
  | 'missingCredentials'
  | 'invalidUsername'
  | 'invalidPassword'
  | 'rejected'
  | 'unreachable'
  | 'timeout'
  | 'protocol'
  | 'keychain'
  | 'unknown';

/** Maps a native connection-test error code to a copy key plus any detail
 * the server sent (the rejection reason). */
export function soulseekTestError(code: string): {
  key: SoulseekTestErrorKey;
  detail?: string;
} {
  const [kind, ...rest] = code.split(':');
  const detail = rest.join(':') || undefined;
  switch (kind) {
    case 'missing-credentials':
      return { key: 'missingCredentials' };
    case 'invalid-username':
      return { key: 'invalidUsername' };
    case 'invalid-password':
      return { key: 'invalidPassword' };
    case 'rejected':
      return { key: 'rejected', detail };
    case 'unreachable':
      return { key: 'unreachable' };
    case 'timeout':
      return { key: 'timeout' };
    case 'protocol':
      return { key: 'protocol' };
    case 'keychain':
      return { key: 'keychain', detail };
    default:
      return { key: 'unknown', detail: code };
  }
}
