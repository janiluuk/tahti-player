import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, 'check-raw-fetch-allowlist.mjs');

describe('check-raw-fetch-allowlist', () => {
  it('passes against the committed allowlist', () => {
    const output = execFileSync(process.execPath, [script], {
      encoding: 'utf8',
    });
    expect(output).toMatch(/raw-fetch allowlist OK/);
  });
});
