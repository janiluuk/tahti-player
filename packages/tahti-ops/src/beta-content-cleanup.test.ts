import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from './cli.mjs';
import {
  defaultFetchLatest,
  isBetaCleanupCandidate,
  parseLatestReleasesBody,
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

  it('parses the latest-releases JSON shape', () => {
    expect(
      parseLatestReleasesBody({
        releases: [{ id: '1', title: 'test' }],
      }),
    ).toEqual([{ id: '1', title: 'test' }]);
    expect(
      parseLatestReleasesBody({
        data: { releases: [{ id: '3', title: 'demo' }] },
      }),
    ).toEqual([{ id: '3', title: 'demo' }]);
    expect(parseLatestReleasesBody([{ id: '2', title: 'asdf' }])).toEqual([
      { id: '2', title: 'asdf' },
    ]);
    expect(parseLatestReleasesBody({})).toEqual([]);
    expect(parseLatestReleasesBody(null)).toEqual([]);
  });

  it('fetches and lists through the dry-run parser', async () => {
    const releases = await defaultFetchLatest(
      'https://api.example.test',
      10,
      async () =>
        ({
          ok: true,
          json: async () => ({
            releases: [
              { id: '1', title: 'test', artistUsername: 'demo' },
              { id: '2', title: 'Real', artistUsername: 'demo' },
            ],
          }),
        }) as Response,
    );
    expect(releases).toHaveLength(2);
    const result = await runBetaContentCleanup({ releases });
    expect(result.output).toContain('test');
    expect(result.output).not.toContain('Real');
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
