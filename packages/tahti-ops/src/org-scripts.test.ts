import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from './cli.mjs';

const SCRIPTS = [
  'backup-drill.sh',
  'install-crons.sh',
  'restore-postgres.sh',
  'pre-destructive-db-snapshot.sh',
  'next-release-tag.sh',
  'release-changelog.sh',
  'release-meta.sh',
  'check-prod-readiness.sh',
  'check-mixcloud-prod.sh',
  'check-revelator-prod.sh',
  'check-distribution-prod.sh',
  'check-tor-exit-list-fresh.mjs',
  'sync-tor-exit-list.mjs',
  'check-design-tokens.sh',
  'check-reference-token-values.sh',
  'check-font-weight-cap.sh',
  'design-conformance-routes.sh',
  'channel-load-test.sh',
  'editor-load-test.sh',
  'docker-disk-cleanup.sh',
  'ci-docker-cleanup.sh',
  'dev-setup.sh',
  'unified-smoke.sh',
  'e2e-screenshots.sh',
  'capture-mobile-screenshots.mjs',
  'demo-live-screenshots.mjs',
  'recover-tahti-radio.sh',
  'recover-stuck-sound-transcodes.sh',
  'trim-bullmq-backlog.sh',
  'redeploy-media-workers.sh',
];

/** Every wrapper, its dry-run line(s), and the script it must resolve. */
const DRY_RUNS: [string[], string[]][] = [
  [['backup', 'drill'], ['dry-run: backup drill']],
  [['backup', 'crons'], ['dry-run: backup crons']],
  [['backup', 'restore'], ['dry-run: backup restore']],
  [
    ['backup', 'restore', 'pg/20260519-030000.sql.gz'],
    ['dry-run: backup restore pg/20260519-030000.sql.gz'],
  ],
  [['backup', 'snapshot'], ['dry-run: backup snapshot']],
  [['release', 'tag'], ['dry-run: release tag']],
  [
    ['release', 'changelog', '2026-12-02-1', 'abc123'],
    ['dry-run: release changelog 2026-12-02-1 abc123'],
  ],
  [['release', 'meta'], ['dry-run: release meta']],
  [['release', 'meta', 'github'], ['dry-run: release meta github']],
  [['check', 'prod'], ['dry-run: check prod']],
  [['check', 'mixcloud'], ['dry-run: check mixcloud']],
  [['check', 'revelator'], ['dry-run: check revelator']],
  [['check', 'distribution'], ['dry-run: check distribution']],
  [['check', 'tor'], ['dry-run: check tor — node']],
  [
    ['check', 'tor', '--sync'],
    ['dry-run: sync tor list — node', 'dry-run: check tor — node'],
  ],
  [
    ['check', 'design'],
    [
      'dry-run: check design tokens',
      'dry-run: check design reference',
      'dry-run: check design font-weight',
    ],
  ],
  [['check', 'design', 'routes'], ['dry-run: check design routes']],
  [['load', 'channel'], ['dry-run: load channel']],
  [
    ['load', 'channel', 'http://localhost:15011/hls/demo/master.m3u8', '25'],
    ['dry-run: load channel http://localhost:15011/hls/demo/master.m3u8 25'],
  ],
  [['load', 'editor', '90'], ['dry-run: load editor 90']],
  [['docker', 'cleanup'], ['dry-run: docker cleanup']],
  [['docker', 'cleanup', '--ci'], ['dry-run: docker cleanup --ci']],
  [['dev', 'setup'], ['dry-run: dev setup']],
  [
    ['stack', 'smoke', '--unified', '--prod'],
    ['dry-run: stack smoke --unified --prod'],
  ],
  [['e2e', 'capture'], ['dry-run: e2e capture desktop']],
  [
    ['e2e', 'capture', 'desktop', '--running'],
    ['dry-run: e2e capture desktop --running'],
  ],
  [['e2e', 'capture', 'mobile'], ['dry-run: e2e capture mobile — node']],
  [['e2e', 'capture', 'live'], ['dry-run: e2e capture live — node']],
  [['recover', 'radio', '--selects'], ['dry-run: recover radio --selects']],
  [
    ['recover', 'transcodes', '--list-only'],
    ['dry-run: recover transcodes --list-only'],
  ],
  [['recover', 'bullmq'], ['dry-run: recover bullmq']],
  [
    ['recover', 'media', '--skip-transcode'],
    ['dry-run: recover media --skip-transcode'],
  ],
];

function fakeOrgRoot(names = SCRIPTS) {
  const root = mkdtempSync(join(tmpdir(), 'tahti-ops-org-'));
  mkdirSync(join(root, 'scripts'));
  for (const name of names) {
    writeFileSync(
      join(root, 'scripts', name),
      name.endsWith('.mjs')
        ? `import { appendFileSync } from 'node:fs';\nappendFileSync(process.env.CALLS, ${JSON.stringify(name)} + ' ' + process.argv.slice(2).join(' ') + '\\n');\n`
        : `#!/usr/bin/env bash\necho "${name} $*" >> "$CALLS"\n`,
    );
  }
  return root;
}

describe('tahti-org script wrappers', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
    errorSpy.mockRestore();
    vi.unstubAllEnvs();
  });

  const output = () =>
    logSpy.mock.calls.map((call) => String(call[0])).join('\n');

  it.each(DRY_RUNS)('dry-runs %j', async (argv, expected) => {
    vi.stubEnv('TAHTI_ORG_ROOT', fakeOrgRoot());
    expect(await main([...argv, '--dry-run'])).toBe(0);
    const lines = output().split('\n');
    expect(lines).toHaveLength(expected.length);
    expected.forEach((line, index) => {
      expect(lines[index].startsWith(line)).toBe(true);
    });
  });

  it('lists the wrappers in help', async () => {
    await main(['--help']);
    for (const [argv] of DRY_RUNS.filter(([path]) => path[0] !== 'e2e')) {
      expect(output()).toContain(`tahti-ops ${argv.slice(0, 2).join(' ')}`);
    }
    expect(output()).toContain(
      'tahti-ops e2e <journeys|tasks|playwright|capture>',
    );
  });

  it('says which script is missing instead of running anything', async () => {
    vi.stubEnv('TAHTI_ORG_ROOT', fakeOrgRoot([]));
    await expect(main(['recover', 'radio', '--dry-run'])).rejects.toThrow(
      /Missing recover-tahti-radio\.sh/,
    );
  });

  it('rejects flags the script does not take', async () => {
    vi.stubEnv('TAHTI_ORG_ROOT', fakeOrgRoot());
    await expect(main(['recover', 'bullmq', '--force'])).rejects.toThrow(
      /Unknown option: --force/,
    );
    await expect(main(['check', 'design', 'colors'])).rejects.toThrow(
      /Unknown design check: colors/,
    );
    await expect(main(['stack', 'smoke', '--prod'])).rejects.toThrow(
      /need --unified/,
    );
    await expect(
      main(['e2e', 'capture', 'mobile', '--running', '--dry-run']),
    ).rejects.toThrow(/--running only applies/);
  });

  it('prints help when release changelog has no tag', async () => {
    expect(await main(['release', 'changelog'])).toBe(0);
    expect(output()).toContain('Usage: tahti-ops release changelog <tag>');
  });

  it('passes args through to the scripts, in order, quietly', async () => {
    const root = fakeOrgRoot();
    const calls = join(root, 'calls.log');
    writeFileSync(calls, '');
    vi.stubEnv('TAHTI_ORG_ROOT', root);
    vi.stubEnv('CALLS', calls);

    expect(await main(['e2e', 'capture', 'desktop', '--running'])).toBe(0);
    expect(await main(['check', 'tor', '--sync'])).toBe(0);
    expect(await main(['recover', 'transcodes', '--list-only'])).toBe(0);

    expect(readFileSync(calls, 'utf8').trim().split('\n')).toEqual([
      'e2e-screenshots.sh --capture',
      'sync-tor-exit-list.mjs ',
      'check-tor-exit-list-fresh.mjs ',
      'recover-stuck-sound-transcodes.sh --list-only',
    ]);
  });
});
