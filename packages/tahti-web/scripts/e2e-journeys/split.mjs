#!/usr/bin/env node
/**
 * Splits the CI journey specs into shards of about equal run time, using the
 * per-test durations in `timings.json` (refresh with `refresh-timings.mjs`).
 * Prints the Playwright location filters (`e2e/<file>:<line>`) for one shard,
 * one per line:
 *
 *   node scripts/e2e-journeys/split.mjs --shard 2/6
 *   node scripts/e2e-journeys/split.mjs --plan 6      every shard's total, to stderr
 *
 * Tests on the same line (a `test()` inside a loop) stay together. Tests
 * missing from the timings file count as the median known duration.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { journeySpecFiles, WEB_DIR } from './specs.mjs';

export const TIMINGS_FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  'timings.json',
);

const FALLBACK_DURATION_MS = 5_000;

export function testKey(file, titlePath) {
  return [file, ...titlePath].join(' › ');
}

/**
 * Tests in a Playwright JSON report (`--list` or a run), with the duration of
 * the first attempt when the report has results. `file` is the spec file;
 * `line` is null when the test is declared in another module (a helper that
 * calls `test()`), since a location filter only matches lines in spec files.
 *
 * @returns {{ file: string, line: number | null, key: string, durationMs: number | null }[]}
 */
export function collectTests(report) {
  const tests = [];
  const walk = (suite, specFile, titlePath) => {
    for (const spec of suite.specs ?? []) {
      const first = spec.tests?.[0]?.results?.[0];
      tests.push({
        file: specFile,
        line: spec.file === specFile ? spec.line : null,
        key: testKey(specFile, [...titlePath, spec.title]),
        durationMs: first ? first.duration : null,
      });
    }
    for (const child of suite.suites ?? []) {
      walk(child, specFile, [...titlePath, child.title]);
    }
  };
  for (const fileSuite of report.suites ?? []) {
    walk(fileSuite, fileSuite.file, []);
  }
  return tests;
}

/** `{ [testKey]: ms }` from one or more Playwright run reports. */
export function timingsFromReports(reports) {
  const timings = {};
  for (const report of reports) {
    for (const test of collectTests(report)) {
      if (test.durationMs !== null) {
        timings[test.key] = test.durationMs;
      }
    }
  }
  return Object.fromEntries(
    Object.entries(timings).sort(([a], [b]) => a.localeCompare(b, 'en')),
  );
}

function median(values) {
  if (values.length === 0) {
    return FALLBACK_DURATION_MS;
  }
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/**
 * One unit per `file:line`, the smallest thing a Playwright location filter
 * selects. A spec with any test declared outside it is one unit for the whole
 * file.
 *
 * @returns {{ location: string, durationMs: number }[]}
 */
export function buildUnits(listed, timings) {
  const fallback = median(Object.values(timings));
  const wholeFiles = new Set(
    listed.filter((test) => test.line === null).map((test) => test.file),
  );
  const units = new Map();
  for (const test of listed) {
    const location = wholeFiles.has(test.file)
      ? `e2e/${test.file}`
      : `e2e/${test.file}:${test.line}`;
    const durationMs = timings[test.key] ?? fallback;
    units.set(location, (units.get(location) ?? 0) + durationMs);
  }
  return [...units].map(([location, durationMs]) => ({ location, durationMs }));
}

/**
 * Longest-first greedy split. Every shard computes the same plan from the
 * same inputs, so the order must not depend on anything else.
 *
 * @returns {{ locations: string[], durationMs: number }[]}
 */
export function planShards(units, count) {
  const shards = Array.from({ length: count }, () => ({
    locations: [],
    durationMs: 0,
  }));
  const ordered = [...units].sort(
    (a, b) =>
      b.durationMs - a.durationMs || a.location.localeCompare(b.location, 'en'),
  );
  for (const unit of ordered) {
    let target = shards[0];
    for (const shard of shards) {
      if (shard.durationMs < target.durationMs) {
        target = shard;
      }
    }
    target.locations.push(unit.location);
    target.durationMs += unit.durationMs;
  }
  for (const shard of shards) {
    shard.locations.sort((a, b) => a.localeCompare(b, 'en'));
  }
  return shards;
}

export function readTimings(file = TIMINGS_FILE) {
  return JSON.parse(readFileSync(file, 'utf8')).tests ?? {};
}

function listJourneyTests() {
  const env = { ...process.env };
  // A run's JSON output settings would send the listing to a file instead of
  // stdout.
  delete env.PLAYWRIGHT_JSON_OUTPUT_NAME;
  delete env.PLAYWRIGHT_JSON_OUTPUT_FILE;
  delete env.PLAYWRIGHT_JSON_OUTPUT_DIR;
  const result = spawnSync(
    join(WEB_DIR, 'node_modules/.bin/playwright'),
    [
      'test',
      '--list',
      '--reporter=json',
      ...journeySpecFiles().map((name) => `e2e/${name}`),
    ],
    { cwd: WEB_DIR, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  if (result.status !== 0) {
    process.stderr.write(result.stderr ?? '');
    throw new Error(`playwright --list exited with ${result.status}`);
  }
  const report = JSON.parse(result.stdout);
  if (report.errors?.length) {
    throw new Error(
      `playwright --list reported errors: ${JSON.stringify(report.errors)}`,
    );
  }
  return collectTests(report);
}

function parseShard(value) {
  const match = /^(\d+)\/(\d+)$/.exec(value ?? '');
  const index = Number(match?.[1]);
  const total = Number(match?.[2]);
  if (!match || index < 1 || index > total) {
    throw new Error(`--shard needs <n>/<total>, got ${value}`);
  }
  return { index, total };
}

function formatSeconds(ms) {
  return `${(ms / 1000).toFixed(0)} s`;
}

function main(argv) {
  const shardArg = argv[argv.indexOf('--shard') + 1];
  const planArg = argv[argv.indexOf('--plan') + 1];
  const total = argv.includes('--plan')
    ? Number(planArg)
    : parseShard(shardArg).total;
  const plan = planShards(buildUnits(listJourneyTests(), readTimings()), total);
  for (const [i, shard] of plan.entries()) {
    process.stderr.write(
      `shard ${i + 1}/${total}: ${shard.locations.length} locations, ${formatSeconds(shard.durationMs)} summed\n`,
    );
  }
  if (argv.includes('--shard')) {
    const { index } = parseShard(shardArg);
    process.stdout.write(`${plan[index - 1].locations.join('\n')}\n`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv.slice(2));
}
