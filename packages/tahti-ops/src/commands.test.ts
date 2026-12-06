import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from './cli.mjs';
import { readEnvFile } from './commands/e2e.mjs';

describe('shortcut commands', () => {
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

  it('lists the new commands in help', async () => {
    await main(['--help']);
    for (const command of [
      'desktop',
      'test',
      'e2e',
      'snapshots',
      'storybook surfaces',
      'github close-external-issue',
    ]) {
      expect(output()).toContain(`tahti-ops ${command}`);
    }
  });

  it('dry-runs storybook surfaces check', async () => {
    expect(await main(['storybook', 'surfaces', '--check', '--dry-run'])).toBe(
      0,
    );
    expect(output()).toContain('dry-run: storybook surfaces --check');
  });

  it('validates the github close-external-issue workflow hook', async () => {
    expect(await main(['github', 'close-external-issue'])).toBe(0);
    expect(output()).toContain('close-external-issue.cjs');
  });

  it('dry-runs desktop build + launch', async () => {
    expect(await main(['desktop', 'run', '--dry-run'])).toBe(0);
    expect(output()).toBe('dry-run: desktop build + launch');
  });

  it('dry-runs a build of origin/master in its own worktree', async () => {
    expect(await main(['desktop', 'latest', '--dry-run'])).toBe(0);
    const lines = output().split('\n');
    expect(lines[0]).toBe(
      'dry-run: fetch origin/master — git fetch origin master',
    );
    expect(lines.slice(1).map((line) => line.split(' — ')[0])).toEqual([
      expect.stringMatching(/^dry-run: (create|check out) /),
      'dry-run: install dependencies',
      'dry-run: build frontend',
      'dry-run: compile desktop app (release)',
      'dry-run: launch desktop app',
    ]);
  });

  it('builds another branch with --ref and skips launching with --no-launch', async () => {
    expect(
      await main([
        'desktop',
        'latest',
        '--ref',
        'feat/x',
        '--no-launch',
        '--dry-run',
      ]),
    ).toBe(0);
    const text = output();
    expect(text).toContain('git fetch origin feat/x');
    expect(text).toContain('origin/feat/x');
    expect(text).not.toContain('launch desktop app');
    expect(text).toMatch(/Built .*release\/tahti-player/);
  });

  it('removes the build worktree with --clean', async () => {
    expect(await main(['desktop', 'latest', '--clean', '--dry-run'])).toBe(0);
    expect(output()).toMatch(/git worktree remove --force .*\.desktop-build/);
  });

  it('rejects a --ref that is not a branch name', async () => {
    await expect(
      main(['desktop', 'latest', '--ref', 'x;rm', '--dry-run']),
    ).rejects.toThrow(/Not a branch name/);
  });

  it('runs the cli, ops and visualizer test groups', async () => {
    expect(await main(['test', 'cli', 'ops', 'visualizer', '--dry-run'])).toBe(
      0,
    );
    const text = output();
    expect(text).toMatch(/pnpm test/);
    expect(text).toContain('test cli');
    expect(text).toContain('pnpm --filter @tahti-player/tahti-ops test');
    expect(text).toContain('pnpm --filter @tahti-player/visualizer test');
  });

  it('rejects an unknown desktop mode', async () => {
    await expect(main(['desktop', 'nope'])).rejects.toThrow(
      /Unknown desktop mode/,
    );
  });

  it('runs every test group by default and passes args after --', async () => {
    expect(await main(['test', '--dry-run'])).toBe(0);
    expect(output()).toBe('dry-run: test all — pnpm test');
    logSpy.mockClear();
    await main(['test', 'web', '--dry-run', '--', 'src/a.test.tsx']);
    expect(output()).toBe(
      'dry-run: test web — pnpm --filter @tahti-player/tahti-web test -- src/a.test.tsx',
    );
  });

  it('dry-runs storage-usage', async () => {
    expect(await main(['check', 'storage-usage', '--dry-run'])).toBe(0);
    expect(output()).toContain('dry-run: check storage-usage');
    expect(output()).toContain('/api/admin/storage/usage');
  });

  it('dry-runs the e2e kinds', async () => {
    await main(['e2e', 'journeys', 'artist', '--dry-run']);
    await main(['e2e', 'tasks', 'listener', '--dry-run']);
    await main(['e2e', 'playwright', '--dry-run']);
    await main(['e2e', 'capture', 'artist', 'admin', '--dry-run']);
    expect(output()).toContain('e2e journeys artist (mock app)');
    expect(output()).toContain('capture-spa.mjs --only artist,admin');
    expect(output()).toContain('listener-tasks-journey.mjs');
    expect(output()).toContain('pnpm test:e2e');
  });

  it('updates snapshot groups and reports what changed', async () => {
    await main(['snapshots', 'update', 'ui', 'player', '--dry-run']);
    expect(output()).toContain('snapshots ui — pnpm exec vitest run -u');
    expect(output()).toContain('snapshots player — pnpm exec vitest run -u');
    expect(output()).toContain(':(glob)packages/player/**/*.snap');
  });

  it('limits a snapshot update to one test file', async () => {
    await main([
      'snapshots',
      'update',
      'ui',
      '--only',
      'packages/ui/src/components/Dialog/Dialog.test.tsx',
      '--dry-run',
    ]);
    expect(output()).toContain(
      'vitest run -u src/components/Dialog/Dialog.test.tsx',
    );
  });

  it('dispatches the web deploy workflow with --ci', async () => {
    await main(['deploy', 'web', '--ci', '--dry-run']);
    expect(output()).toContain(
      'gh workflow run deploy-production.yml --ref master',
    );
  });

  it('dry-runs stack up and stack down', async () => {
    const root = mkdtempSync(join(tmpdir(), 'tahti-ops-org-'));
    mkdirSync(join(root, 'scripts'));
    writeFileSync(join(root, 'scripts/stack-up.sh'), '#!/bin/bash\necho up\n');
    vi.stubEnv('TAHTI_ORG_ROOT', root);
    await main(['stack', 'up', '--seed', '--dry-run']);
    expect(output()).toContain('dry-run: stack up');
    logSpy.mockClear();
    await main(['stack', 'down', '--dry-run']);
    expect(output()).toContain('dry-run: stack down');
  });

  it('dry-runs the next ops inventory commands', async () => {
    const root = mkdtempSync(join(tmpdir(), 'tahti-ops-org-'));
    mkdirSync(join(root, 'scripts'));
    for (const name of [
      'status-monitor.sh',
      'db-migrate-deploy.sh',
      'init-secrets.sh',
      'init-minio-buckets.sh',
      'backup.sh',
    ]) {
      writeFileSync(join(root, 'scripts', name), '#!/bin/bash\n');
    }
    vi.stubEnv('TAHTI_ORG_ROOT', root);

    for (const command of [
      ['stack', 'status', '--dry-run'],
      ['deploy', 'migrate', '--image', '--dry-run'],
      ['init', 'secrets', '--dry-run'],
      ['init', 'buckets', '--dry-run'],
      ['backup', 'run', '--dry-run'],
      ['backup', 'postgres', '--dry-run'],
      ['backup', 'minio', '--dry-run'],
      ['backup', 'restore-test', '--dry-run'],
    ]) {
      expect(await main(command)).toBe(0);
    }

    expect(output().split('\n')).toEqual([
      'dry-run: stack status',
      'dry-run: deploy migrate',
      'dry-run: init secrets',
      'dry-run: init buckets',
      'dry-run: backup run',
      'dry-run: backup postgres',
      'dry-run: backup minio',
      'dry-run: backup restore-test',
    ]);
  });

  it('dry-runs the local CI check chain', async () => {
    await main(['check', 'ci', '--dry-run']);
    const text = output();
    expect(text).toContain('dry-run: ci lint');
    expect(text).toContain('prettier --check');
    expect(text).toContain('dry-run: ci type-check');
  });

  it('dry-runs the rollback rehearsal check without --apply', async () => {
    await main(['check', 'rollback', 'HEAD', '--dry-run']);
    expect(output()).toContain('check rollback');
    expect(output()).toContain('rollback-rehearsal.sh HEAD');
    expect(output()).not.toContain('--apply');
  });

  it('reads credentials from an env file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tahti-ops-env-'));
    const path = join(dir, 'e2e.env');
    writeFileSync(
      path,
      '# creds\nTAHTI_E2E_EMAIL=a@b.c\n\nTAHTI_E2E_PASSWORD="x y"\n',
    );
    expect(readEnvFile(path)).toEqual({
      TAHTI_E2E_EMAIL: 'a@b.c',
      TAHTI_E2E_PASSWORD: 'x y',
    });
  });
});
