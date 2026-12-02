import { join } from 'node:path';

import { playerRoot } from '../paths.mjs';
import { runProgram, runSteps } from '../run-script.mjs';

export const CI_WORKFLOW = 'ci.yml';
export const DIGEST_ARTIFACT = 'snapshot-digest';

/**
 * Builds the Vitest snapshot digest from the last test run with the
 * scripts/ci/* scripts; CI calls this after a failed Test step. A missing
 * baseline only warns: the digest then counts every mismatch as new.
 */
export function runCiDigest({
  baseline = false,
  gate = false,
  gateOnly = false,
  publicBaseUrl = '',
  dryRun = false,
  env = process.env,
  log = console.error,
} = {}) {
  const root = playerRoot();
  const ciScript = (name) => join('scripts', 'ci', name);
  const steps = [];

  if (baseline && !gateOnly) {
    steps.push(async ({ dryRun: dry }) => {
      const result = await runProgram(
        'bash',
        [ciScript('fetch-snapshot-baseline.sh'), CI_WORKFLOW, DIGEST_ARTIFACT],
        { dryRun: dry, cwd: root, env, label: 'ci digest baseline' },
      );
      if (result.exitCode !== 0) {
        log(
          'warning: no master snapshot baseline; every mismatch counts as new',
        );
        return { ...result, exitCode: 0 };
      }
      return result;
    });
  }

  if (!gateOnly) {
    steps.push(({ dryRun: dry }) =>
      runProgram('node', [ciScript('build-snapshot-digest.mjs')], {
        dryRun: dry,
        cwd: root,
        env: publicBaseUrl
          ? { ...env, SNAPSHOT_DIFF_PUBLIC_BASE_URL: publicBaseUrl }
          : env,
        label: 'ci digest build',
      }),
    );
  }

  if (gate || gateOnly) {
    steps.push(({ dryRun: dry }) =>
      runProgram('node', [ciScript('should-fail-core-tests.mjs')], {
        dryRun: dry,
        cwd: root,
        env,
        label: 'ci digest gate',
      }),
    );
  }

  return runSteps(steps, { dryRun });
}
