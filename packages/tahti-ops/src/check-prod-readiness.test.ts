import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from './cli.mjs';
import {
  PROD_READINESS_CHECKS,
  PROD_READINESS_RELATED,
  reportCsrfMode,
  reportHcaptchaParity,
  runCheckProdReadiness,
} from './commands/check-prod-readiness.mjs';

describe('check prod-readiness', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('reports hCaptcha parity and CSRF mode helpers', () => {
    expect(
      reportHcaptchaParity({
        env: { HCAPTCHA_SECRET: 'sec', VITE_HCAPTCHA_SITEKEY: '' },
      }).ok,
    ).toBe(false);
    expect(
      reportHcaptchaParity({
        env: {},
      }).ok,
    ).toBe(true);
    expect(
      reportCsrfMode({ env: { CSRF_PROTECTION: 'report' } }).output,
    ).toContain('report');
  });

  it('aggregates injected checks and exits 1 when any fail', async () => {
    const result = await runCheckProdReadiness({
      env: { CSRF_PROTECTION: 'off' },
      runOrg: async () => ({ exitCode: 0, output: 'ok' }),
      runHcaptchaScript: async () => null,
      hcaptcha: () => ({ ok: true, output: 'hCaptcha ok' }),
      csrf: () => ({ ok: true, mode: 'off', output: 'CSRF mode: off' }),
      runMailDns: async () => ({
        exitCode: 1,
        output: 'FAIL mailo._domainkey',
      }),
    });
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('FAIL mail-dns');
    expect(result.output).toMatch(/OK\s+minio-cors/);
  });

  it('dry-runs without calling host scripts', async () => {
    expect(await main(['check', 'prod-readiness', '--dry-run'])).toBe(0);
    expect(String(logSpy.mock.calls[0][0])).toBe(
      `dry-run: check prod-readiness — ${PROD_READINESS_CHECKS.join(', ')}; also ${PROD_READINESS_RELATED.join('; ')}`,
    );
  });

  it('is listed in help', async () => {
    await main(['--help']);
    expect(String(logSpy.mock.calls[0][0])).toContain(
      'tahti-ops check prod-readiness',
    );
  });
});
