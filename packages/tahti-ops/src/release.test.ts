import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { main } from './cli.mjs';
import {
  bumpVersion,
  resolveReleaseVersion,
  runReleasePrepare,
} from './commands/release.mjs';

describe('release prepare', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  const output = () =>
    logSpy.mock.calls.map((call) => String(call[0])).join('\n');

  it('is listed in help', async () => {
    await main(['--help']);
    expect(output()).toContain(
      'tahti-ops release prepare [<version>|patch|minor|major]',
    );
  });

  it('shows command help', async () => {
    expect(await main(['release', 'prepare', '--help'])).toBe(0);
    expect(output()).toContain('--build');
    expect(output()).toContain('pnpm release:prepare');
  });

  it('dry-runs the version bump and prints the push command', async () => {
    expect(await main(['release', 'prepare', '99.0.0', '--dry-run'])).toBe(0);
    expect(output()).toBe(
      [
        'dry-run: release player@99.0.0 (bump, metainfo, commit, tag) — node packages/tools/src/prepare-release.mjs 99.0.0',
        'Next: git push origin player@99.0.0',
      ].join('\n'),
    );
  });

  it('adds the Tauri bundle with --build', async () => {
    await main(['release', 'prepare', '99.0.0', '--build', '--dry-run']);
    expect(output()).toContain(
      'dry-run: desktop bundle — pnpm --filter @tahti-player/player tauri build',
    );
  });

  it('releases the next patch when no version is given', async () => {
    const root = mkdtempSync(join(tmpdir(), 'tahti-ops-release-'));
    mkdirSync(join(root, 'packages/player'), { recursive: true });
    writeFileSync(
      join(root, 'packages/player/package.json'),
      JSON.stringify({ version: '1.47.460' }),
    );
    expect(resolveReleaseVersion(undefined, root)).toBe('1.47.461');
    expect(resolveReleaseVersion('minor', root)).toBe('1.48.0');
    expect(resolveReleaseVersion('major', root)).toBe('2.0.0');
    expect(resolveReleaseVersion('1.50.0', root)).toBe('1.50.0');
  });

  it('bumps each part of the version', () => {
    expect(bumpVersion('1.2.3')).toBe('1.2.4');
    expect(bumpVersion('1.2.3', 'minor')).toBe('1.3.0');
    expect(bumpVersion('1.2.3', 'major')).toBe('2.0.0');
    expect(() => bumpVersion('x')).toThrow(/not semver/);
  });

  it('rejects a malformed version', async () => {
    await expect(
      main(['release', 'prepare', 'v1.2', '--dry-run']),
    ).rejects.toThrow(/Not a semver version: v1.2/);
  });

  it('rejects unknown options', async () => {
    await expect(
      main(['release', 'prepare', '99.0.0', '--push', '--dry-run']),
    ).rejects.toThrow(/Unknown option: --push/);
  });

  it('refuses a version whose tag already exists', async () => {
    const root = mkdtempSync(join(tmpdir(), 'tahti-ops-release-'));
    const git = (...args: string[]) =>
      execFileSync('git', args, { cwd: root, stdio: 'ignore' });
    git('init', '-q');
    git(
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.invalid',
      'commit',
      '-q',
      '--allow-empty',
      '-m',
      'init',
    );
    git('tag', 'player@1.0.0');

    await expect(
      runReleasePrepare('1.0.0', { dryRun: true, root }),
    ).rejects.toThrow(/Tag player@1.0.0 already exists/);
  });
});
