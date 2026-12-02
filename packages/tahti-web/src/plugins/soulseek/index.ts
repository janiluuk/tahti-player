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

type SoulseekTransferErrorKey =
  | 'disabled'
  | 'busy'
  | 'queryTooShort'
  | 'serverClosed'
  | 'peerUnreachable'
  | 'denied'
  | 'incomplete'
  | 'listenPort'
  | 'io';

const TRANSFER_ERRORS: Record<string, SoulseekTransferErrorKey> = {
  disabled: 'disabled',
  busy: 'busy',
  'query-too-short': 'queryTooShort',
  'server-closed': 'serverClosed',
  'peer-unreachable': 'peerUnreachable',
  denied: 'denied',
  incomplete: 'incomplete',
  'listen-port': 'listenPort',
  io: 'io',
};

/** Maps a native search/download error code to a `soulseekCard` copy key
 * (sign-in failures reuse the connection-test copy). */
export function soulseekTransferError(code: string): {
  key:
    | `search.errors.${SoulseekTransferErrorKey}`
    | `testErrors.${SoulseekTestErrorKey}`;
  detail: string;
} {
  const [kind, ...rest] = code.split(':');
  const transfer = TRANSFER_ERRORS[kind];
  if (transfer) {
    return { key: `search.errors.${transfer}`, detail: rest.join(':') };
  }
  const test = soulseekTestError(code);
  return { key: `testErrors.${test.key}`, detail: test.detail ?? '' };
}

/** The file name from a peer's path, which is usually Windows-style. */
export function soulseekFileName(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path;
}

/** Soulseek usernames are free text; never show one that is an email. */
export function soulseekDisplayUser(username: string): string | null {
  return username.includes('@') ? null : username;
}
