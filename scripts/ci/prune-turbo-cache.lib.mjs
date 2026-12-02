import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * Task hashes this job's turbo runs used or wrote, read from the run
 * summaries turbo leaves in `.turbo/runs` when TURBO_RUN_SUMMARY is set.
 *
 * @param {string} runsDir
 * @returns {Set<string> | null} null when there is no summary to go by
 */
export function hashesFromRunSummaries(runsDir) {
  let files;
  try {
    files = readdirSync(runsDir).filter((name) => name.endsWith('.json'));
  } catch {
    return null;
  }
  if (files.length === 0) {
    return null;
  }
  const hashes = new Set();
  for (const name of files) {
    const summary = JSON.parse(readFileSync(path.join(runsDir, name), 'utf8'));
    for (const task of summary.tasks ?? []) {
      if (task.hash) {
        hashes.add(task.hash);
      }
    }
  }
  return hashes;
}

/**
 * Groups `.turbo/cache` files by task hash: `<hash>.tar.zst`,
 * `<hash>-meta.json` and `<hash>-manifest.json` belong to one entry.
 *
 * @param {string} cacheDir
 * @returns {{ hash: string, files: string[], bytes: number, mtimeMs: number }[]}
 */
export function listCacheEntries(cacheDir) {
  let names;
  try {
    names = readdirSync(cacheDir);
  } catch {
    return [];
  }
  const entries = new Map();
  for (const name of names) {
    const hash = name.split(/[.-]/)[0];
    const file = path.join(cacheDir, name);
    const stat = statSync(file);
    const entry = entries.get(hash) ?? {
      hash,
      files: [],
      bytes: 0,
      mtimeMs: 0,
    };
    entry.files.push(file);
    entry.bytes += stat.size;
    entry.mtimeMs = Math.max(entry.mtimeMs, stat.mtimeMs);
    entries.set(hash, entry);
  }
  return [...entries.values()];
}

/**
 * Picks the entries to delete: everything this job's runs did not touch
 * (when summaries exist), then the oldest of the rest until the total fits
 * `maxBytes`.
 *
 * @param {{ hash: string, bytes: number, mtimeMs: number }[]} entries
 * @param {Set<string> | null} used
 * @param {number} maxBytes
 * @returns {{ remove: string[], keptBytes: number }}
 */
export function planPrune(entries, used, maxBytes) {
  const remove = [];
  const kept = [];
  for (const entry of entries) {
    if (used && !used.has(entry.hash)) {
      remove.push(entry.hash);
    } else {
      kept.push(entry);
    }
  }
  kept.sort((a, b) => b.mtimeMs - a.mtimeMs);
  let keptBytes = 0;
  for (const entry of kept) {
    if (keptBytes + entry.bytes > maxBytes) {
      remove.push(entry.hash);
    } else {
      keptBytes += entry.bytes;
    }
  }
  return { remove, keptBytes };
}

/**
 * @param {{ turboDir: string, maxBytes: number }} options
 */
export function pruneTurboCache({ turboDir, maxBytes }) {
  const cacheDir = path.join(turboDir, 'cache');
  const runsDir = path.join(turboDir, 'runs');
  const entries = listCacheEntries(cacheDir);
  const used = hashesFromRunSummaries(runsDir);
  const beforeBytes = entries.reduce((sum, entry) => sum + entry.bytes, 0);
  const { remove, keptBytes } = planPrune(entries, used, maxBytes);
  const removeSet = new Set(remove);
  for (const entry of entries) {
    if (removeSet.has(entry.hash)) {
      for (const file of entry.files) {
        rmSync(file, { force: true });
      }
    }
  }
  rmSync(runsDir, { recursive: true, force: true });
  return {
    beforeEntries: entries.length,
    beforeBytes,
    afterEntries: entries.length - removeSet.size,
    afterBytes: keptBytes,
    usedKnown: used !== null,
  };
}
