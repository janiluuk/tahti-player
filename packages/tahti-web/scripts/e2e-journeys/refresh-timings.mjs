#!/usr/bin/env node
/**
 * Rewrites `timings.json` from the `e2e-mock-timings-<n>` artifacts (one
 * Playwright JSON report per journey shard) of an E2E journeys run on master:
 *
 *   node scripts/e2e-journeys/refresh-timings.mjs              latest green master run (e2e-journeys.yml)
 *   node scripts/e2e-journeys/refresh-timings.mjs --run <id>   that run
 *   node scripts/e2e-journeys/refresh-timings.mjs --from <dir> reports already on disk
 *
 * Needs `gh` signed in for the first two. Commit the result; `split.mjs`
 * reads only the checked-in file so every shard plans the same split.
 */
import { spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { TIMINGS_FILE, timingsFromReports } from './split.mjs';

function gh(args) {
  const result = spawnSync('gh', args, { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`gh ${args.join(' ')} failed: ${result.stderr}`);
  }
  return result.stdout;
}

function latestGreenMasterRun() {
  const [run] = JSON.parse(
    gh([
      'run',
      'list',
      '--workflow',
      'e2e-journeys.yml',
      '--branch',
      'master',
      '--status',
      'success',
      '--limit',
      '1',
      '--json',
      'databaseId',
    ]),
  );
  if (!run) {
    throw new Error(
      'No successful e2e-journeys.yml run on master (the e2e-mock-timings-* artifacts expire after 30 days; re-run the workflow on master)',
    );
  }
  return String(run.databaseId);
}

function findReports(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      found.push(...findReports(path));
    } else if (name.endsWith('.json')) {
      found.push(path);
    }
  }
  return found;
}

function main(argv) {
  const flag = (name) =>
    argv.includes(name) ? argv[argv.indexOf(name) + 1] : null;
  let dir = flag('--from');
  let source = dir ? `local:${dir}` : null;
  let downloaded = null;
  if (!dir) {
    const runId = flag('--run') ?? latestGreenMasterRun();
    downloaded = mkdtempSync(join(tmpdir(), 'e2e-timings-'));
    gh([
      'run',
      'download',
      runId,
      '--pattern',
      'e2e-mock-timings-*',
      '--dir',
      downloaded,
    ]);
    dir = downloaded;
    source = `e2e-journeys.yml run ${runId}`;
  }
  try {
    const reports = findReports(dir).map((path) =>
      JSON.parse(readFileSync(path, 'utf8')),
    );
    if (reports.length === 0) {
      throw new Error(`No timing reports under ${dir}`);
    }
    const tests = timingsFromReports(reports);
    writeFileSync(
      TIMINGS_FILE,
      `${JSON.stringify({ source, tests }, null, 2)}\n`,
    );
    console.log(
      `${Object.keys(tests).length} test timings from ${reports.length} reports (${source}) -> ${TIMINGS_FILE}`,
    );
  } finally {
    if (downloaded) {
      rmSync(downloaded, { recursive: true, force: true });
    }
  }
}

main(process.argv.slice(2));
