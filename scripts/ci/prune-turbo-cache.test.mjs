import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { planPrune, pruneTurboCache } from './prune-turbo-cache.lib.mjs';

function entry(turboDir, hash, bytes, ageSeconds) {
  const cache = path.join(turboDir, 'cache');
  mkdirSync(cache, { recursive: true });
  const time = Date.now() / 1000 - ageSeconds;
  for (const [name, size] of [
    [`${hash}.tar.zst`, bytes],
    [`${hash}-meta.json`, 10],
  ]) {
    const file = path.join(cache, name);
    writeFileSync(file, Buffer.alloc(size));
    utimesSync(file, time, time);
  }
}

function summary(turboDir, hashes) {
  const runs = path.join(turboDir, 'runs');
  mkdirSync(runs, { recursive: true });
  writeFileSync(
    path.join(runs, `${hashes[0]}.json`),
    JSON.stringify({ tasks: hashes.map((hash) => ({ hash })) }),
  );
}

describe('planPrune', () => {
  it('drops entries the run did not use, then the oldest over the cap', () => {
    const entries = [
      { hash: 'old', bytes: 50, mtimeMs: 1 },
      { hash: 'a', bytes: 60, mtimeMs: 2 },
      { hash: 'b', bytes: 60, mtimeMs: 3 },
    ];
    assert.deepEqual(planPrune(entries, new Set(['a', 'b']), 100), {
      remove: ['old', 'a'],
      keptBytes: 60,
    });
  });

  it('keeps the newest within the cap when no summary exists', () => {
    const entries = [
      { hash: 'a', bytes: 60, mtimeMs: 1 },
      { hash: 'b', bytes: 60, mtimeMs: 2 },
    ];
    assert.deepEqual(planPrune(entries, null, 100).remove, ['a']);
  });
});

describe('pruneTurboCache', () => {
  it('keeps only this run’s entries and removes the summaries', () => {
    const turboDir = mkdtempSync(path.join(tmpdir(), 'turbo-prune-'));
    entry(turboDir, 'aaaa', 100, 10);
    entry(turboDir, 'bbbb', 100, 1000);
    summary(turboDir, ['aaaa']);
    const result = pruneTurboCache({ turboDir, maxBytes: 1024 * 1024 });
    assert.deepEqual(readdirSync(path.join(turboDir, 'cache')).sort(), [
      'aaaa-meta.json',
      'aaaa.tar.zst',
    ]);
    assert.equal(existsSync(path.join(turboDir, 'runs')), false);
    assert.equal(result.afterEntries, 1);
    assert.equal(result.afterBytes, 110);
  });
});
