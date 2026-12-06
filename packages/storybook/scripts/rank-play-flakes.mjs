#!/usr/bin/env node
/**
 * Rank Storybook play files by duration and failure from a vitest log
 * (census-plays.mjs writes `<out>.vitest.log`). Used by the Storybook
 * census workflow to surface the slowest / flakiest files first.
 *
 *   node scripts/rank-play-flakes.mjs path/to/census.vitest.log
 *   options: --out <csv> (default stdout), --top <n> (default 40)
 */
import { readFileSync, writeFileSync } from 'node:fs';

function parseArgs(argv) {
  const options = { out: null, top: 40, log: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out') {
      options.out = argv[++i];
    } else if (arg === '--top') {
      options.top = Number(argv[++i]);
    } else if (!arg.startsWith('-')) {
      options.log = arg;
    }
  }
  return options;
}

/** @typedef {{ file: string, durationMs: number, failed: boolean }} RankRow */

function parseVitestLog(text) {
  /** @type {Map<string, RankRow>} */
  const byFile = new Map();
  const fileLine =
    /(?:✓|×|FAIL|PASS)\s+(\S+\.(?:stories|mdx)\.[jt]sx?)\s+\((\d+(?:\.\d+)?)\s*(ms|s)\)/g;
  let match;
  while ((match = fileLine.exec(text)) !== null) {
    const file = match[1];
    const raw = Number(match[2]);
    const durationMs = match[3] === 's' ? raw * 1000 : raw;
    const failed = /^(?:×|FAIL)/.test(match[0]);
    const previous = byFile.get(file);
    if (!previous || durationMs > previous.durationMs || failed) {
      byFile.set(file, {
        file,
        durationMs,
        failed: Boolean(previous?.failed || failed),
      });
    }
  }

  const failBlocks = [
    ...text.matchAll(/(?:FAIL|×)\s+(\S+\.(?:stories|mdx)\.[jt]sx?)/g),
  ];
  for (const block of failBlocks) {
    const file = block[1];
    const row = byFile.get(file) ?? { file, durationMs: 0, failed: true };
    row.failed = true;
    byFile.set(file, row);
  }

  return [...byFile.values()].sort((a, b) => {
    if (a.failed !== b.failed) {
      return a.failed ? -1 : 1;
    }
    return b.durationMs - a.durationMs;
  });
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options.log) {
    process.stderr.write(
      'usage: node scripts/rank-play-flakes.mjs <vitest.log> [--out ranks.csv] [--top 40]\n',
    );
    process.exitCode = 2;
    return;
  }
  const text = readFileSync(options.log, 'utf8');
  const ranked = parseVitestLog(text);
  const top = ranked.slice(0, options.top);
  const lines = [
    'rank,file,duration_ms,failed',
    ...top.map(
      (row, index) =>
        `${index + 1},${row.file},${Math.round(row.durationMs)},${row.failed ? 1 : 0}`,
    ),
  ];
  const body = `${lines.join('\n')}\n`;
  if (options.out) {
    writeFileSync(options.out, body);
  } else {
    process.stdout.write(body);
  }
  const failed = ranked.filter((row) => row.failed).length;
  process.stderr.write(
    `ranked ${ranked.length} files (${failed} failed); wrote top ${top.length}\n`,
  );
}

main();
