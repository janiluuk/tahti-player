#!/usr/bin/env node
/**
 * Shrinks `.turbo` before a CI job saves it to the Actions cache: keeps only
 * the entries this job's turbo runs used or wrote, capped at --max-mb.
 *
 * Usage: node scripts/ci/prune-turbo-cache.mjs [--max-mb=250] [--dir=.turbo]
 */
import { appendFileSync } from 'node:fs';
import path from 'node:path';

import { pruneTurboCache } from './prune-turbo-cache.lib.mjs';

const DEFAULT_MAX_MB = 250;

let maxMb = DEFAULT_MAX_MB;
let turboDir = '.turbo';
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('--max-mb=')) {
    maxMb = Number(arg.slice('--max-mb='.length));
  } else if (arg.startsWith('--dir=')) {
    turboDir = arg.slice('--dir='.length);
  }
}

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1);
const result = pruneTurboCache({
  turboDir: path.resolve(turboDir),
  maxBytes: maxMb * 1024 * 1024,
});
const line = `turbo cache: ${result.beforeEntries} entries / ${mb(result.beforeBytes)} MB -> ${result.afterEntries} / ${mb(result.afterBytes)} MB (cap ${maxMb} MB${result.usedKnown ? '' : '; no run summary, kept the newest'})`;
console.log(line);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`);
}
