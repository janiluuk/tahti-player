import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  E2E_DIR,
  JOURNEY_SPEC_GLOBS,
  journeySpecFiles,
  listSpecFiles,
  MANUAL_SPECS,
  matchesGlob,
  WEB_DIR,
} from './specs.mjs';
import {
  buildUnits,
  collectTests,
  planShards,
  readTimings,
  timingsFromReports,
} from './split.mjs';

const JOURNEYS_WORKFLOW = join(
  WEB_DIR,
  '../../.github/workflows/e2e-journeys.yml',
);

describe('CI journey spec list', () => {
  it('runs every spec under e2e/ unless it is listed as manual', () => {
    const inCi = new Set(journeySpecFiles());
    const missing = listSpecFiles().filter(
      (name) => !inCi.has(name) && !(name in MANUAL_SPECS),
    );
    expect(
      missing,
      'add these specs to JOURNEY_SPEC_GLOBS in scripts/e2e-journeys/specs.mjs, or to MANUAL_SPECS with the reason',
    ).toEqual([]);
  });

  it('keeps manual specs real and out of the CI globs', () => {
    for (const [name, reason] of Object.entries(MANUAL_SPECS)) {
      expect(existsSync(join(E2E_DIR, name)), name).toBe(true);
      expect(String(reason).trim(), name).not.toBe('');
      expect(journeySpecFiles(), name).not.toContain(name);
    }
  });

  it('has no glob that matches nothing', () => {
    const specs = listSpecFiles();
    const unused = JOURNEY_SPEC_GLOBS.filter(
      (glob) => !specs.some((name) => matchesGlob(name, glob)),
    );
    expect(unused).toEqual([]);
  });

  it('is what the e2e-journeys workflow runs', () => {
    const workflow = readFileSync(JOURNEYS_WORKFLOW, 'utf8');
    expect(workflow).toContain('node scripts/e2e-journeys/split.mjs --shard');
    expect(workflow).not.toMatch(/playwright test e2e\/[^\n]*--shard=/);
  });

  // split.mjs hands out single tests by line, so a serial group would be torn
  // across shards.
  it('has no serial-mode journeys', () => {
    const serial = journeySpecFiles().filter((name) =>
      /mode:\s*['"]serial['"]|describe\.serial/.test(
        readFileSync(join(E2E_DIR, name), 'utf8'),
      ),
    );
    expect(serial).toEqual([]);
  });

  it('matches globs on whole file names only', () => {
    expect(matchesGlob('use-cases-artist.spec.ts', 'use-cases-*.spec.ts')).toBe(
      true,
    );
    expect(matchesGlob('use-cases.spec.tsx', 'use-cases-*.spec.ts')).toBe(
      false,
    );
    expect(matchesGlob('xnav-chrome.spec.ts', 'nav-chrome.spec.ts')).toBe(
      false,
    );
  });
});

const report = (durations) => ({
  suites: [
    {
      title: 'a.spec.ts',
      file: 'a.spec.ts',
      specs: [
        {
          title: 'one',
          file: 'a.spec.ts',
          line: 3,
          tests: [{ results: durations ? [{ duration: durations[0] }] : [] }],
        },
      ],
      suites: [
        {
          title: 'group',
          file: 'a.spec.ts',
          specs: [
            {
              title: 'two',
              file: 'a.spec.ts',
              line: 9,
              tests: [
                { results: durations ? [{ duration: durations[1] }] : [] },
              ],
            },
          ],
        },
      ],
    },
    {
      title: 'b.spec.ts',
      file: 'b.spec.ts',
      specs: [
        {
          title: 'from a helper',
          file: 'helpers/shared.ts',
          line: 20,
          tests: [{ results: durations ? [{ duration: durations[2] }] : [] }],
        },
        {
          title: 'own',
          file: 'b.spec.ts',
          line: 4,
          tests: [{ results: durations ? [{ duration: durations[3] }] : [] }],
        },
      ],
    },
  ],
});

describe('journey shard split', () => {
  it('reads first-attempt durations keyed by spec file and title path', () => {
    expect(timingsFromReports([report([100, 200, 300, 400])])).toEqual({
      'a.spec.ts › group › two': 200,
      'a.spec.ts › one': 100,
      'b.spec.ts › from a helper': 300,
      'b.spec.ts › own': 400,
    });
  });

  it('keeps a spec with helper-declared tests whole, others by line', () => {
    const units = buildUnits(collectTests(report(null)), {
      'a.spec.ts › one': 1000,
      'a.spec.ts › group › two': 3000,
    });
    expect(units).toEqual([
      { location: 'e2e/a.spec.ts:3', durationMs: 1000 },
      { location: 'e2e/a.spec.ts:9', durationMs: 3000 },
      { location: 'e2e/b.spec.ts', durationMs: 6000 },
    ]);
  });

  it('sums tests that share a line (a test() in a loop)', () => {
    const listed = [
      { file: 'c.spec.ts', line: 5, key: 'c › x', durationMs: null },
      { file: 'c.spec.ts', line: 5, key: 'c › y', durationMs: null },
    ];
    expect(buildUnits(listed, { 'c › x': 10, 'c › y': 20 })).toEqual([
      { location: 'e2e/c.spec.ts:5', durationMs: 30 },
    ]);
  });

  it('balances shards by duration, not by count', () => {
    const units = [
      { location: 'e2e/long.spec.ts:1', durationMs: 60_000 },
      ...Array.from({ length: 6 }, (_, i) => ({
        location: `e2e/short.spec.ts:${i + 1}`,
        durationMs: 10_000,
      })),
    ];
    const plan = planShards(units, 2);
    expect(plan.map((shard) => shard.durationMs)).toEqual([60_000, 60_000]);
    expect(plan[0].locations).toEqual(['e2e/long.spec.ts:1']);
    expect(plan.flatMap((shard) => shard.locations).sort()).toEqual(
      units.map((unit) => unit.location).sort(),
    );
  });

  it('gives the same plan whatever order the units arrive in', () => {
    const units = Array.from({ length: 30 }, (_, i) => ({
      location: `e2e/s.spec.ts:${i}`,
      durationMs: 1000 + (i % 7) * 500,
    }));
    expect(planShards([...units].reverse(), 6)).toEqual(planShards(units, 6));
  });

  it('keeps the checked-in timings within a minute per shard', () => {
    const timings = readTimings();
    const listed = Object.keys(timings).map((key) => ({
      file: key.split(' › ')[0],
      line: 1,
      key,
      durationMs: null,
    }));
    const units = buildUnits(
      listed.map((test, i) => ({ ...test, line: i })),
      timings,
    );
    const totals = planShards(units, 6).map((shard) => shard.durationMs);
    // Two workers per shard: wall time is about half the summed time.
    expect((Math.max(...totals) - Math.min(...totals)) / 2).toBeLessThan(
      60_000,
    );
  });
});
