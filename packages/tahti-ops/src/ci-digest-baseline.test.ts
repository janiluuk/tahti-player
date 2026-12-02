import { describe, expect, it, vi } from 'vitest';

const calls: string[] = [];

vi.mock('./run-script.mjs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./run-script.mjs')>();
  return {
    ...actual,
    runProgram: vi.fn(async (_program: string, _args: string[], options) => {
      calls.push(options.label);
      return {
        exitCode: options.label === 'ci digest baseline' ? 1 : 0,
        output: '',
        label: options.label,
      };
    }),
  };
});

const { runCiDigest } = await import('./commands/ci-digest.mjs');

describe('tahti-ops ci digest without a master baseline', () => {
  it('warns and still builds and gates the digest', async () => {
    const log = vi.fn();
    const result = await runCiDigest({ baseline: true, gate: true, log });
    expect(result.exitCode).toBe(0);
    expect(calls).toEqual([
      'ci digest baseline',
      'ci digest build',
      'ci digest gate',
    ]);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('no master snapshot baseline'),
    );
  });
});
