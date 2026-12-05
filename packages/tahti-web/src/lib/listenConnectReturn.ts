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
  let marked: string | null;
  try {
    marked = globalThis.sessionStorage?.getItem(KEY) ?? null;
    if (marked === provider) {
      globalThis.sessionStorage?.removeItem(KEY);
    }
  } catch {
    return null;
  }
  const param = RETURN_PARAM[provider];
  if (marked !== provider || !param) {
    return null;
  }
  const value = typeof status === 'string' && status ? status : 'error';
  return `/?${param}=${encodeURIComponent(value)}`;
}
