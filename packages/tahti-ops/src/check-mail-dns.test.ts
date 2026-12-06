import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from './cli.mjs';
import {
  classifyDkimTarget,
  runCheckMailDns,
} from './commands/check-mail-dns.mjs';

describe('check mail-dns', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('flags apex CNAMEs and accepts Mailgun targets', () => {
    expect(classifyDkimTarget('tahti.live.')).toMatchObject({
      ok: false,
      status: 'apex',
    });
    expect(
      classifyDkimTarget('mailo._domainkey.eu.mailgun.org.'),
    ).toMatchObject({ ok: true, status: 'mailgun' });
  });

  it('fails when a DKIM CNAME points at the apex', async () => {
    const resolveCname = async (name: string) =>
      name.startsWith('mailo.')
        ? ['tahti.live.']
        : ['mailo._domainkey.eu.mailgun.org.'];
    const result = await runCheckMailDns({ resolveCname });
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('apex SPF');
    expect(result.output).toContain('Owner must fix DNS');
  });

  it('passes when every CNAME targets Mailgun', async () => {
    const resolveCname = async () => ['mailo._domainkey.eu.mailgun.org.'];
    const result = await runCheckMailDns({ resolveCname });
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('OK');
  });

  it('dry-runs without resolving and is listed in help', async () => {
    expect(await main(['check', 'mail-dns', '--dry-run'])).toBe(0);
    expect(String(logSpy.mock.calls[0][0])).toBe(
      'dry-run: check mail-dns — resolve CNAME mailo._domainkey.tahti.live, k1._domainkey.tahti.live',
    );
    await main(['--help']);
    expect(String(logSpy.mock.calls.at(-1)?.[0])).toContain(
      'tahti-ops check mail-dns',
    );
  });
});
