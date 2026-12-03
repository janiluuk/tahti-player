import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const script = join(
  dirname(fileURLToPath(import.meta.url)),
  'check-hcaptcha-env.mjs',
);

function run(env) {
  return spawnSync(process.execPath, [script], {
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
}

describe('check-hcaptcha-env', () => {
  it('passes when the secret is unset', () => {
    const result = run({
      HCAPTCHA_SECRET: '',
      VITE_HCAPTCHA_SITEKEY: '',
    });
    expect(result.status).toBe(0);
  });

  it('passes when both secret and site key are set', () => {
    const result = run({
      HCAPTCHA_SECRET: 'sec',
      VITE_HCAPTCHA_SITEKEY: 'site',
    });
    expect(result.status).toBe(0);
  });

  it('fails when the secret is set without a site key', () => {
    const result = run({
      HCAPTCHA_SECRET: 'sec',
      VITE_HCAPTCHA_SITEKEY: '',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/HCAPTCHA_SECRET is set/);
  });
});
