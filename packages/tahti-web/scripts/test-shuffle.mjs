#!/usr/bin/env node
/**
 * Hunts state leaking between test files under `isolate: false`: runs the
 * unit tests with the file order shuffled, once per seed, then reruns every
 * failing file on its own. A file that fails shuffled but passes alone
 * depends on what ran before it in its worker (see docs/agent/TESTING.md).
 *
 *   node scripts/test-shuffle.mjs                 three random seeds
 *   node scripts/test-shuffle.mjs 101 202 303     these seeds
 *   options: --runs <n> (random seeds, default 3), plus any vitest filters
 *            after `--` (e.g. `-- src/views/studio`)
 *
 * Exits 1 when any seed had a failure, so it can gate a CI job.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const webDir = fileURLToPath(new URL('..', import.meta.url));

function parseArgs(argv) {
  const separator = argv.indexOf('--');
  const own = separator < 0 ? argv : argv.slice(0, separator);
  const filters = separator < 0 ? [] : argv.slice(separator + 1);
  let runs = 3;
  const seeds = [];
  for (let i = 0; i < own.length; i += 1) {
    if (own[i] === '--runs') {
      runs = Number(own[++i]);
    } else if (/^\d+$/.test(own[i])) {
      seeds.push(Number(own[i]));
    } else {
      throw new Error(`Unknown argument: ${own[i]}`);
    }
  }
  while (seeds.length < runs) {
    seeds.push(Math.floor(Math.random() * 1_000_000));
  }
  return { seeds, filters };
}

function vitest(args) {
  const result = spawnSync(
    'pnpm',
    ['exec', 'vitest', 'run', '--exclude', 'e2e/**', ...args],
    {
      cwd: webDir,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      env: { ...process.env, LC_ALL: 'en_US.UTF-8', FORCE_COLOR: '0' },
    },
  );
  return { code: result.status, output: `${result.stdout}${result.stderr}` };
}

function failingFiles(output) {
  const files = new Set();
  for (const match of output.matchAll(/^ FAIL {2}(\S+\.test\.tsx?)/gm)) {
    files.add(match[1]);
  }
  return [...files].sort();
}

function counts(output) {
  return (
    output
      .split('\n')
      .filter((line) => /^\s+(Test Files|Tests) /.test(line))
      .map((line) => line.trim())
      .join(' · ') || 'no summary (vitest crashed?)'
  );
}

const { seeds, filters } = parseArgs(process.argv.slice(2));
const report = [];
for (const seed of seeds) {
  process.stdout.write(`seed ${seed}: running…\n`);
  const run = vitest([
    '--sequence.shuffle.files',
    `--sequence.seed=${seed}`,
    ...filters,
  ]);
  const failing = failingFiles(run.output);
  process.stdout.write(`seed ${seed}: ${counts(run.output)}\n`);
  const files = failing.map((file) => {
    const alone = vitest([file]);
    return { file, alone: alone.code === 0 ? 'passes alone' : 'fails alone' };
  });
  for (const { file, alone } of files) {
    process.stdout.write(`  ${file}: ${alone}\n`);
  }
  report.push({ seed, code: run.code, files });
}

const leaky = report.flatMap(({ seed, files }) =>
  files
    .filter((file) => file.alone === 'passes alone')
    .map((file) => `${file.file} (seed ${seed})`),
);
process.stdout.write(
  `\n${report.filter((r) => r.code === 0).length}/${report.length} seeds passed.` +
    (leaky.length > 0
      ? `\nOrder-dependent (rerun with the seed and bisect the files before it):\n  ${leaky.join('\n  ')}\n`
      : '\n'),
);
if (report.some((r) => r.code !== 0)) {
  process.exitCode = 1;
}
