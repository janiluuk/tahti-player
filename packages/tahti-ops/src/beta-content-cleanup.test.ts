import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from './cli.mjs';
import {
  isBetaCleanupCandidate,
  planBetaContentCleanup,
  runBetaContentCleanup,
} from './commands/beta-content-cleanup.mjs';

describe('content beta-cleanup', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('matches obvious beta titles', () => {
    expect(isBetaCleanupCandidate('test')).toBe(true);
    expect(isBetaCleanupCandidate('asdada')).toBe(true);
    expect(isBetaCleanupCandidate('demo set')).toBe(true);
    expect(isBetaCleanupCandidate('Aurora Drift')).toBe(false);
  });

  it('lists candidates from a release dump', async () => {
    const plan = planBetaContentCleanup([
      { id: '1', title: 'test', artistUsername: 'yaniho' },
      { id: '2', title: 'Real Album', artistUsername: 'yaniho' },
    ]);
    expect(plan.candidates).toHaveLength(1);

    const result = await runBetaContentCleanup({
      fetchLatest: async () => [
        { id: '1', title: 'test', artistUsername: 'demo' },
        { id: '2', title: 'Real Album', artistUsername: 'demo' },
      ],
    });
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('test');
    expect(result.output).not.toContain('Real Album');
  });

  it('dry-runs and is listed in help', async () => {
    expect(await main(['content', 'beta-cleanup', '--dry-run'])).toBe(0);
    expect(String(logSpy.mock.calls[0][0])).toBe(
      'dry-run: content beta-cleanup — GET https://api.tahti.live/api/releases/latest?limit=50',
    );
    await main(['--help']);
    expect(String(logSpy.mock.calls.at(-1)?.[0])).toContain(
      'tahti-ops content beta-cleanup',
    );
  });
});
