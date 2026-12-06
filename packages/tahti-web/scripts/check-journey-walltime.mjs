#!/usr/bin/env node
/**
 * Soft assert: journey shard wall times from a timings JSON artifact should
 * stay within `median + maxSkewMs` (default 60s). Exit 0 always unless
 * --strict is set.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const fileArg = args.find((a) => !a.startsWith('-'));
const maxSkewMs = 60_000;

function usage() {
  console.log(
    'Usage: node check-journey-walltime.mjs <timings.json> [--strict]',
  );
}

if (!fileArg) {
  usage();
  process.exit(strict ? 1 : 0);
}

const file = path.resolve(fileArg);
if (!fs.existsSync(file)) {
  console.log(`journey walltime: missing ${file} (ok for dry docs)`);
  process.exit(0);
}

const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
const durations = Array.isArray(raw)
  ? raw.map((row) => Number(row.duration ?? row.wall ?? row))
  : Object.values(raw).map((row) =>
      typeof row === 'number' ? row : Number(row?.duration ?? row?.wall ?? 0),
    );
const nums = durations
  .filter((n) => Number.isFinite(n) && n > 0)
  .sort((a, b) => a - b);
if (nums.length === 0) {
  console.log('journey walltime: no durations in artifact');
  process.exit(0);
}
const mid = Math.floor(nums.length / 2);
const median =
  nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid];
const outliers = nums.filter((n) => n > median + maxSkewMs);
const report = `journey walltime: n=${nums.length} median=${Math.round(median)}ms skew>${maxSkewMs}ms → ${outliers.length} outlier(s)`;
console.log(report);
if (outliers.length && strict) {
  process.exit(1);
}
