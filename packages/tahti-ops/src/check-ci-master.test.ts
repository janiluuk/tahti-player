import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from './cli.mjs';
import {
  failedJobs,
  runCheckCiMaster,
  summarizeRuns,
} from './commands/check-ci-master.mjs';

const run = (id: number, conclusion: string, status = 'completed') => ({
  databaseId: id,
  status,
  conclusion,
  displayTitle: `run ${id}`,
  headSha: `abcdef${id}0000`,
  createdAt: '2026-12-05T10:00:00Z',
  url: `https://github.com/janiluuk/tahti-player/actions/runs/${id}`,
});

const jobs = [
  { name: 'test-web (1/4)', conclusion: 'success', steps: [] },
  {
    name: 'storybook (2/3)',
    conclusion: 'failure',
    steps: [
      { name: 'Set up job', conclusion: 'success' },
      { name: 'Run plays', conclusion: 'failure' },
    ],
  },
];

describe('check ci-master', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('keeps only failed jobs with their failing steps', () => {
    expect(failedJobs(jobs)).toEqual([
      { name: 'storybook (2/3)', steps: ['Run plays'] },
    ]);
    expect(failedJobs(undefined)).toEqual([]);
  });

  it('tallies runs and lists failing jobs under red runs', () => {
    const summary = summarizeRuns(
      [run(3, 'success'), run(2, 'failure'), run(1, '', 'in_progress')],
      { 2: jobs },
    );
    expect(summary.failed).toBe(1);
    expect(summary.output).toContain('1 success, 1 failure, 1 in_progress');
    expect(summary.output).toContain('failure');
    expect(summary.output).toContain(
      'failing job: storybook (2/3) — Run plays',
    );
    expect(summary.output).not.toContain('test-web');
  });

  it('asks gh only for failed runs jobs and exits 0 unless strict', () => {
    const calls: string[][] = [];
    const gh = (args: string[]) => {
      calls.push(args);
      return args[1] === 'list'
        ? JSON.stringify([run(2, 'failure'), run(1, 'success')])
        : JSON.stringify({ jobs });
    };
    const lenient = runCheckCiMaster({ gh });
    expect(lenient.exitCode).toBe(0);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toEqual(
      expect.arrayContaining(['ci.yml', 'master', '10']),
    );
    expect(calls[1].slice(0, 3)).toEqual(['run', 'view', '2']);
    expect(runCheckCiMaster({ gh, strict: true }).exitCode).toBe(1);
  });

  it('exits 0 in strict mode when every run is green', () => {
    const gh = () => JSON.stringify([run(1, 'success')]);
    expect(runCheckCiMaster({ gh, strict: true }).exitCode).toBe(0);
  });

  it('dry-runs without calling gh', async () => {
    expect(await main(['check', 'ci-master', '--dry-run'])).toBe(0);
    expect(String(logSpy.mock.calls[0][0])).toBe(
      'dry-run: check ci-master — gh run list --workflow ci.yml --branch master --limit 10 --json databaseId,status,conclusion,displayTitle,headSha,createdAt,url',
    );
  });

  it('is listed in help and rejects a bad limit', async () => {
    await main(['--help']);
    expect(String(logSpy.mock.calls[0][0])).toContain(
      'tahti-ops check ci-master',
    );
    await expect(main(['check', 'ci-master', '--limit', '0'])).rejects.toThrow(
      /positive integer/,
    );
  });
});
