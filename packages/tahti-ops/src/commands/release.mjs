import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { OpsError, playerRoot } from '../paths.mjs';
import { runProgram, runSteps } from '../run-script.mjs';

const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const BUMP_KINDS = ['patch', 'minor', 'major'];

/** Next `major.minor.patch` after `current` for a bump kind. */
export function bumpVersion(current, kind = 'patch') {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(current ?? '');
  if (!match) {
    throw new OpsError(`Current player version is not semver: ${current}`);
  }
  const [major, minor, patch] = match.slice(1).map(Number);
  if (kind === 'major') {
    return `${major + 1}.0.0`;
  }
  if (kind === 'minor') {
    return `${major}.${minor + 1}.0`;
  }
  return `${major}.${minor}.${patch + 1}`;
}

function currentPlayerVersion(root) {
  const pkg = JSON.parse(
    readFileSync(join(root, 'packages/player/package.json'), 'utf8'),
  );
  return pkg.version;
}

/** Turns `undefined`, `patch`, `minor`, `major` or an explicit semver into the
 * version to release. */
export function resolveReleaseVersion(input, root = playerRoot()) {
  if (!input || BUMP_KINDS.includes(input)) {
    return bumpVersion(currentPlayerVersion(root), input || 'patch');
  }
  return input;
}

function tagExists(tag, root) {
  try {
    execFileSync('git', ['rev-parse', '-q', '--verify', `refs/tags/${tag}`], {
      cwd: root,
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
}

/** Bumps the desktop version (next patch when `version` is omitted), updates the metainfo, commits and tags
 * `player@<version>`; with `build`, also builds the Tauri bundle. */
export async function runReleasePrepare(
  version,
  { dryRun = false, build = false, root = playerRoot() } = {},
) {
  version = resolveReleaseVersion(version, root);
  if (!VERSION_PATTERN.test(version)) {
    throw new OpsError(`Not a semver version: ${version}`);
  }
  const tag = `player@${version}`;
  if (tagExists(tag, root)) {
    throw new OpsError(`Tag ${tag} already exists`);
  }

  const steps = [
    ({ dryRun: dry }) =>
      runProgram('node', ['packages/tools/src/prepare-release.mjs', version], {
        dryRun: dry,
        cwd: root,
        label: `release ${tag} (bump, metainfo, commit, tag)`,
      }),
  ];
  if (build) {
    steps.push(({ dryRun: dry }) =>
      runProgram(
        'pnpm',
        ['--filter', '@tahti-player/player', 'tauri', 'build'],
        {
          dryRun: dry,
          cwd: root,
          label: 'desktop bundle',
        },
      ),
    );
  }

  const result = await runSteps(steps, { dryRun });
  if (result.exitCode !== 0) {
    return result;
  }
  const next = `Next: git push origin ${tag}`;
  return {
    exitCode: 0,
    output: result.output ? `${result.output}\n${next}` : next,
  };
}
