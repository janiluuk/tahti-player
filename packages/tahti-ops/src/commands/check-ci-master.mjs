import { execFileSync } from 'node:child_process';

import { OpsError, playerRoot } from '../paths.mjs';
import { CI_WORKFLOW } from './ci-digest.mjs';

export const DEFAULT_RUN_LIMIT = 10;
export const DEFAULT_BRANCH = 'master';

const RUN_FIELDS =
  'databaseId,status,conclusion,displayTitle,headSha,createdAt,url';

function defaultGh(args) {
  try {
    return execFileSync('gh', args, {
      cwd: playerRoot(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    const detail = String(error.stderr || error.message).trim();
    throw new OpsError(`gh ${args.slice(0, 2).join(' ')} failed: ${detail}`);
  }
}

export function failedJobs(jobs) {
  return (jobs ?? [])
    .filter(
      (job) => job.conclusion === 'failure' || job.conclusion === 'timed_out',
    )
    .map((job) => ({
      name: job.name,
      steps: (job.steps ?? [])
        .filter((step) => step.conclusion === 'failure')
        .map((step) => step.name),
    }));
}

function runState(run) {
  if (run.status !== 'completed') {
    return run.status;
  }
  return run.conclusion || 'unknown';
}

function describeRun(run, failures) {
  const sha = String(run.headSha ?? '').slice(0, 7);
  const day = String(run.createdAt ?? '').slice(0, 10);
  const lines = [
    `${runState(run).padEnd(10)} ${day} ${sha} ${run.displayTitle} (${run.url})`,
  ];
  for (const job of failures) {
    const steps = job.steps.length > 0 ? ` — ${job.steps.join(', ')}` : '';
    lines.push(`    failing job: ${job.name}${steps}`);
  }
  return lines;
}

export function summarizeRuns(runs, jobsByRun = {}, branch = DEFAULT_BRANCH) {
  const counts = {};
  const lines = [];
  for (const run of runs) {
    const state = runState(run);
    counts[state] = (counts[state] ?? 0) + 1;
    lines.push(...describeRun(run, failedJobs(jobsByRun[run.databaseId])));
  }
  const tally = Object.entries(counts)
    .map(([state, count]) => `${count} ${state}`)
    .join(', ');
  const failed = (counts.failure ?? 0) + (counts.timed_out ?? 0);
  return {
    failed,
    output: [
      `Last ${runs.length} ${branch} runs: ${tally || 'none found'}`,
      ...lines,
    ].join('\n'),
  };
}

/** Last master CI runs with the failing jobs and steps of each red run. */
export function runCheckCiMaster({
  limit = DEFAULT_RUN_LIMIT,
  branch = DEFAULT_BRANCH,
  workflow = CI_WORKFLOW,
  strict = false,
  dryRun = false,
  gh = defaultGh,
} = {}) {
  const listArgs = [
    'run',
    'list',
    '--workflow',
    workflow,
    '--branch',
    branch,
    '--limit',
    String(limit),
    '--json',
    RUN_FIELDS,
  ];
  if (dryRun) {
    return {
      exitCode: 0,
      output: `dry-run: check ci-master — gh ${listArgs.join(' ')}`,
    };
  }
  const runs = JSON.parse(gh(listArgs) || '[]');
  const jobsByRun = {};
  for (const run of runs) {
    if (run.status === 'completed' && run.conclusion === 'failure') {
      const view = JSON.parse(
        gh(['run', 'view', String(run.databaseId), '--json', 'jobs']) || '{}',
      );
      jobsByRun[run.databaseId] = view.jobs ?? [];
    }
  }
  const summary = summarizeRuns(runs, jobsByRun, branch);
  return {
    exitCode: strict && summary.failed > 0 ? 1 : 0,
    output: summary.output,
  };
}
