import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { i18n } from '@tahti-player/i18n';

import { useLanguageStore } from '../stores/languageStore';
import { registerRequest } from './client-auth';

const input = {
  email: 'nova@example.com',
  password: 'Password-A1',
  username: 'nova',
  displayName: 'Nova',
};

async function sentUiLocale() {
  const fetchMock = vi.fn(
    async () =>
      new Response(JSON.stringify({ message: 'ok' }), { status: 201 }),
  );
  vi.stubGlobal('fetch', fetchMock);
  await registerRequest(input);
  const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
  return JSON.parse(String(init.body)).uiLocale;
}

describe('registerRequest language', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_FORCE_MOCK', '0');
    vi.stubEnv('VITE_ALLOW_MOCK_FALLBACK', '0');
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    useLanguageStore.setState({ choice: 'auto' });
    await i18n.changeLanguage('en_US');
  });

  it('sends the language the visitor picked', async () => {
    useLanguageStore.setState({ choice: 'fi_FI' });
    expect(await sentUiLocale()).toBe('fi');
    useLanguageStore.setState({ choice: 'en_US' });
    expect(await sentUiLocale()).toBe('en');
  });

  it('sends Finnish when the app is showing Finnish on its own', async () => {
    useLanguageStore.setState({ choice: 'auto' });
    await i18n.changeLanguage('fi_FI');
    expect(await sentUiLocale()).toBe('fi');
  });

  it('keeps following the browser otherwise', async () => {
    useLanguageStore.setState({ choice: 'auto' });
    await i18n.changeLanguage('en_US');
    expect(await sentUiLocale()).toBeNull();
  });
});
