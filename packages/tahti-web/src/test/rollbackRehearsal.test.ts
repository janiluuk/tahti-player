import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = join(__dirname, '..', '..', '..', '..');
const script = join(
  repoRoot,
  'packages/tahti-web/deploy/rollback-rehearsal.sh',
);

describe('deploy/rollback-rehearsal.sh', () => {
  it('dry-run prints the plan and exits 0 without --apply', () => {
    const out = execFileSync('bash', [script], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(out).toMatch(/Rollback rehearsal/);
    expect(out).toMatch(/dry-run:/);
    expect(out).not.toMatch(/Checking out/);
  });
});
