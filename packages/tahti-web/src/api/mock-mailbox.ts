/**
 * Offline stand-in for the verification mail. The confirmation link lives in
 * sessionStorage so a full navigation to `/verify` still sees it, the same
 * way a mail catcher would keep the message across a page load.
 */

type Entry = { token: string; verified: boolean };

const KEY = 'tahti-web-mock-mailbox';

let memory: Record<string, Entry> = {};

function storage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

function load(): Record<string, Entry> {
  const store = storage();
  if (!store) {
    return memory;
  }
  try {
    const raw = store.getItem(KEY);
    memory = raw ? (JSON.parse(raw) as Record<string, Entry>) : {};
  } catch {
    memory = {};
  }
  return memory;
}

function save(next: Record<string, Entry>): void {
  memory = next;
  const store = storage();
  if (!store) {
    return;
  }
  store.setItem(KEY, JSON.stringify(next));
}

function address(email: string): string {
  return email.trim().toLowerCase();
}

export function issueMockVerification(email: string): string {
  const box = { ...load() };
  const token = `mock-verify-${address(email).replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 10)}`;
  box[address(email)] = { token, verified: false };
  save(box);
  return token;
}

export function mockVerificationPath(email: string): string | null {
  const entry = load()[address(email)];
  if (!entry || entry.verified) {
    return null;
  }
  return `/verify?token=${encodeURIComponent(entry.token)}`;
}

export function mockAccountNeedsVerification(email: string): boolean {
  const entry = load()[address(email)];
  return Boolean(entry && !entry.verified);
}

/** `ok` marks the address verified. `used` is a second visit. `missing` is
 * a link this mailbox issued and then replaced. `untracked` is a token the
 * mailbox never created (older mock links). */
export function confirmMockVerification(
  token: string,
): 'ok' | 'used' | 'missing' | 'untracked' {
  const box = { ...load() };
  const hit = Object.entries(box).find(([, entry]) => entry.token === token);
  if (!hit) {
    return /^mock-verify-.+-[a-z0-9]{8}$/.test(token) ? 'missing' : 'untracked';
  }
  const [email, entry] = hit;
  if (entry.verified) {
    return 'used';
  }
  box[email] = { ...entry, verified: true };
  save(box);
  return 'ok';
}

export function clearMockMailbox(): void {
  save({});
}
