const KEY = 'tahti-web-listen-connect-return';

const RETURN_PARAM: Record<string, string> = {
  soundcloud: 'sc',
  spotify: 'spotify',
};

export function markListenConnectReturn(service: string): void {
  try {
    globalThis.sessionStorage?.setItem(KEY, service);
  } catch {
    return;
  }
}

export function takeListenConnectReturn(
  provider: string,
  status: unknown,
): string | null {
  try {
    const marked = globalThis.sessionStorage?.getItem(KEY) ?? null;
    const param = RETURN_PARAM[provider];
    if (marked !== provider || !param) {
      return null;
    }
    globalThis.sessionStorage?.removeItem(KEY);
    const value = typeof status === 'string' && status ? status : 'error';
    return `/?${param}=${encodeURIComponent(value)}`;
  } catch {
    return null;
  }
}
