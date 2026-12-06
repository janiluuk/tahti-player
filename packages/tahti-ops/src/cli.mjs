#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { runBackup } from './commands/backup-status.mjs';
import {
  DEFAULT_API_BASE as BETA_API_BASE,
  DEFAULT_LIMIT as BETA_CLEANUP_LIMIT,
  runBetaContentCleanup,
} from './commands/beta-content-cleanup.mjs';
import { checkCdnCors } from './commands/check-cdn-cors.mjs';
import {
  DEFAULT_RUN_LIMIT,
  runCheckCiMaster,
} from './commands/check-ci-master.mjs';
import { runCheckCi } from './commands/check-ci.mjs';
import { checkCsrfMode } from './commands/check-csrf-mode.mjs';
import { checkEventsImport } from './commands/check-events-import.mjs';
import { checkGrafanaHost } from './commands/check-grafana-host.mjs';
import { checkListenEventRetention } from './commands/check-listen-event-retention.mjs';
import {
  DEFAULT_DOMAIN as MAIL_DNS_DOMAIN,
  DEFAULT_SELECTORS as MAIL_DNS_SELECTORS,
  runCheckMailDns,
} from './commands/check-mail-dns.mjs';
import { checkOpenapiGaps } from './commands/check-openapi-gaps.mjs';
import { checkPeaksBackfill } from './commands/check-peaks-backfill.mjs';
import { runCheckProdReadiness } from './commands/check-prod-readiness.mjs';
import { checkPublicCoverMigrate } from './commands/check-public-cover-migrate.mjs';
import { checkPublicCovers } from './commands/check-public-covers.mjs';
import {
  BASELINE_FILE,
  LINE_LIMIT,
  runCheckSize,
} from './commands/check-size.mjs';
import { runCheckStorageUsage } from './commands/check-storage-usage.mjs';
import { runCiDigest } from './commands/ci-digest.mjs';
import { deployTargets, runDeploy } from './commands/deploy.mjs';
import { desktopModes, runDesktop } from './commands/desktop.mjs';
import { runCheckRollback, runE2e } from './commands/e2e.mjs';
import { runEnv } from './commands/env.mjs';
import { runGithubCloseExternalIssue } from './commands/github.mjs';
import { runInit } from './commands/init.mjs';
import {
  ORG_COMMANDS,
  runOrgSteps,
  unifiedSmokeSteps,
} from './commands/org-scripts.mjs';
import { runPackageAur } from './commands/package-aur.mjs';
import {
  runFlathubUpdate,
  runFlatpakSources,
} from './commands/package-flatpak.mjs';
import { runRegistryThemePrPrep } from './commands/registry-theme-pr.mjs';
import { runReleasePrepare } from './commands/release.mjs';
import {
  listSnapshots,
  snapshotGroups,
  updateSnapshots,
} from './commands/snapshots.mjs';
import { runStackOperation } from './commands/stack-ops.mjs';
import { runStackSmoke } from './commands/stack-smoke.mjs';
import { runStackDown, runStackUp } from './commands/stack-up.mjs';
import { runStorybookSurfaces } from './commands/storybook.mjs';
import { runTests, testGroups } from './commands/test.mjs';
import { OpsError } from './paths.mjs';

const ENVIRONMENT_HELP = `Environment:
  TAHTI_ORG_ROOT   Path to the tahti-org checkout (default: ../tahti-org from this monorepo)
  DEPLOY_HOST      SSH host for env / deploy stack (default: vimage; use local for this machine)
  DEPLOY_PATH      Project path on the host (default: /srv/tahti)`;

const COMMANDS = [
  {
    path: ['env'],
    usage: 'tahti-ops env [<args…>] [--dry-run]',
    summary: 'Read or change production stack.env overrides on the deploy host',
    details: `Preferred entry for stack.env on the deploy host.

Examples:
  tahti-ops env list
  tahti-ops env get RATE_LIMIT_AUTH_MAX
  tahti-ops env set RATE_LIMIT_AUTH_MAX=600 --apply
  tahti-ops env preset ratelimit-loose --dry-run`,
    passthrough: true,
    run: (_parsed, argv) => {
      const dryRun = argv.includes('--dry-run');
      const args = argv.filter((arg) => arg !== '--dry-run');
      return runEnv(args, { dryRun });
    },
  },
  {
    path: ['stack', 'smoke'],
    usage:
      'tahti-ops stack smoke [--unified [--prod|--e2e|--seed|--all]] [--dry-run]',
    summary:
      'Bring up the Docker stack and probe API, web, and browser surfaces',
    details: `Long-running local compose smoke (needs Docker), stack-smoke.sh.
  --unified   Run the phased unified-smoke.sh instead (local phases by default):
    --prod    + production HTTP checks (read-only)
    --e2e     + vital flows and user journeys (stack up)
    --seed    seed e2e demo fixtures before --e2e
    --all     --prod and --e2e
  --dry-run   Print the action without running it`,
    passthrough: true,
    allowEmpty: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      if (args.includes('--unified')) {
        return runOrgSteps(
          unifiedSmokeSteps(args.filter((arg) => arg !== '--unified')),
          { dryRun },
        );
      }
      if (args.length > 0) {
        throw new OpsError(
          `Unknown option: ${args[0]} (unified-smoke flags need --unified)`,
        );
      }
      return runStackSmoke({ dryRun });
    },
  },
  {
    path: ['stack', 'up'],
    usage: 'tahti-ops stack up [--seed] [--no-cache] [--dry-run]',
    summary: 'Bring up the local Docker stack (sibling tahti-org compose)',
    details: `Wraps \`$TAHTI_ORG_ROOT/scripts/stack-up.sh\` (same checkout as stack smoke).
  --seed      Load screenshot demo fixtures after migrate
  --no-cache  Rebuild images without cache
  --dry-run   Print the action without running it`,
    passthrough: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      const unknown = args.find(
        (arg) =>
          arg.startsWith('-') && arg !== '--seed' && arg !== '--no-cache',
      );
      if (unknown) {
        throw new OpsError(`Unknown option: ${unknown}`);
      }
      return runStackUp(args, { dryRun });
    },
  },
  {
    path: ['stack', 'down'],
    usage: 'tahti-ops stack down [--dry-run]',
    summary: 'Tear down the local Docker stack',
    details: `Wraps \`stack-up.sh --down\` in the tahti-org checkout.
  --dry-run   Print the action without running it`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) => runStackDown({ dryRun: Boolean(values['dry-run']) }),
  },
  {
    path: ['stack', 'status'],
    usage: 'tahti-ops stack status [--dry-run]',
    summary: 'Probe the production API, web app, transparency, and status page',
    details: `Uses API_URL and APP_URL when set, otherwise the production hosts.
  --dry-run   Print the action without running it`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runStackOperation('status', {
        dryRun: Boolean(values['dry-run']),
      }),
  },
  {
    path: ['release', 'prepare'],
    usage:
      'tahti-ops release prepare [<version>|patch|minor|major] [--build] [--dry-run]',
    summary:
      'Bump the desktop version, update the metainfo, commit and tag player@<version>',
    details: `Runs packages/tools/src/prepare-release.mjs (same as pnpm release:prepare),
then prints the push command. Pushing the tag starts release-player.yml.
With no version it releases the next patch after packages/player/package.json;
patch, minor or major pick the bump instead of a typed version.
  --build     Also build the Tauri bundle locally afterwards
  --dry-run   Print each step without running it

Examples:
  tahti-ops release prepare --dry-run
  tahti-ops release prepare minor
  tahti-ops release prepare 1.48.0 --dry-run`,
    passthrough: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      const build = args.includes('--build');
      const rest = args.filter((arg) => arg !== '--build');
      const unknown = rest.find((arg) => arg.startsWith('-'));
      if (unknown) {
        throw new OpsError(`Unknown option: ${unknown}`);
      }
      return runReleasePrepare(rest[0], { dryRun, build });
    },
  },
  {
    path: ['deploy'],
    usage:
      'tahti-ops deploy <stack|worker|minio|migrate|all|web|storybook> [--dry-run] [flags]',
    summary:
      'Deploy the production stack, worker, MinIO, the web app (beta.tahti.live) or Storybook',
    details: `Targets:
  stack    compose stack on DEPLOY_HOST (vimage) — flags: --no-cache --down
  worker   remote transcode worker — flags: --bootstrap-env
  minio    remote MinIO node — flags: --bootstrap-env
  migrate  apply sibling Prisma migrations — flag: --image (needs DATABASE_URL; with --image also TAG)
  all      stack, then worker, then minio
  web      build tahti-web and ship it to beta.tahti.live (deploy-vimage.sh over SSH);
           --ci dispatches the Deploy production GitHub workflow instead
  storybook  build Storybook and ship it to the Storybook host

  --dry-run   Print each step without running it`,
    passthrough: true,
    run: (_parsed, argv) => {
      const dryRun = argv.includes('--dry-run');
      const args = argv.filter((arg) => arg !== '--dry-run');
      const target = args[0];
      if (!target) {
        throw new OpsError(
          `Missing deploy target (try: all, ${deployTargets().join(', ')})`,
        );
      }
      return runDeploy(target, {
        dryRun,
        extraArgs: args.slice(1),
      });
    },
  },
  {
    path: ['package', 'flatpak'],
    usage:
      'tahti-ops package flatpak <sources [--out <dir>]|flathub <version>> [--dry-run]',
    summary:
      'Generate Flatpak dependency sources, or open the Flathub update PR for a release',
    details: `Actions:
  sources [--out <dir>]  Write pnpm-sources.json and cargo-sources.json
                         (default dir: packaging/flatpak, gitignored)
  flathub <version>      Clone flathub/live.tahti.player, regenerate sources, fill
                         live.tahti.player.yml.template for player@<version>, push a
                         branch and open a PR (needs GH_TOKEN). Run by update-flathub.yml.

Needs flatpak-node-generator and python3 (skipped on --dry-run).
  --dry-run   Print each step without running it`,
    passthrough: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      const { value: outDir, rest } = takeOption(args, '--out');
      const unknown = rest.find((arg) => arg.startsWith('-'));
      if (unknown) {
        throw new OpsError(`Unknown option: ${unknown}`);
      }
      if (rest[0] === 'sources') {
        return runFlatpakSources({ dryRun, outDir });
      }
      if (rest[0] === 'flathub') {
        return runFlathubUpdate(rest[1], { dryRun });
      }
      throw new OpsError(
        'Try: tahti-ops package flatpak sources | flathub <version>',
      );
    },
  },
  {
    path: ['init', 'secrets'],
    usage: 'tahti-ops init secrets [--dry-run]',
    summary: 'Create the production Docker Swarm secrets interactively',
    details: `Run once on a Swarm manager. Existing secrets are skipped and secret
values stay on stdin; this command does not persist them to disk.
  --dry-run   Print the action without running it`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runInit('secrets', { dryRun: Boolean(values['dry-run']) }),
  },
  {
    path: ['init', 'buckets'],
    usage: 'tahti-ops init buckets [--dry-run]',
    summary: 'Create MinIO buckets, lifecycle rules, and access policies',
    details: `Run once after the first production deploy. Requires the MinIO client
and a running stack; reads the root password from the Docker secret when possible.
  --dry-run   Print the action without running it`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runInit('buckets', { dryRun: Boolean(values['dry-run']) }),
  },
  ...[
    [
      'run',
      'Run Postgres and MinIO backups, then push the local copies off-host',
    ],
    ['postgres', 'Create and retain a Postgres dump'],
    ['minio', 'Mirror MinIO data to local disk and the configured DR alias'],
    [
      'restore-test',
      'Restore the latest Postgres dump into a temporary container',
    ],
    ['status', 'Show latest Postgres and MinIO backup ages'],
  ].map(([action, summary]) => ({
    path: ['backup', action],
    usage: `tahti-ops backup ${action} [--dry-run]`,
    summary,
    details: `Wraps the sibling tahti-org backup runner.
  --dry-run   Print the action without running it`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runBackup(action, { dryRun: Boolean(values['dry-run']) }),
  })),
];

const splitDryRun = (argv) => ({
  dryRun: argv.includes('--dry-run'),
  args: argv.filter((arg) => arg !== '--dry-run'),
});

function takeOption(args, name) {
  const index = args.indexOf(name);
  if (index === -1) {
    return { value: null, rest: args };
  }
  const value = args[index + 1];
  if (!value || value.startsWith('--')) {
    throw new OpsError(`${name} needs a value`);
  }
  return { value, rest: [...args.slice(0, index), ...args.slice(index + 2)] };
}

COMMANDS.push(
  {
    path: ['desktop'],
    usage:
      'tahti-ops desktop <run|latest|launch|dev|bundle|android> [--dry-run]',
    summary:
      'Build and launch the desktop app, run it in dev mode, bundle it, or run it on Android',
    details: `Modes:
${Object.entries(desktopModes())
  .map(([mode, text]) => `  ${mode.padEnd(8)} ${text}`)
  .join('\n')}

Needs Rust and the Tauri system packages (see AGENTS.md → Environment).
latest shares this checkout's Rust target dir, so rebuilds are incremental.
android runs \`tauri android init\` first when src-tauri/gen/android is missing.
android release builds a signed APK and checksum in artifacts/android; use --target aarch64 for a phone-only build.`,
    passthrough: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      return runDesktop(args[0], { dryRun, extraArgs: args.slice(1) });
    },
  },
  {
    path: ['test'],
    usage: 'tahti-ops test [<group>…] [--dry-run] [-- <vitest args>]',
    summary:
      'Run tests by group: web, ui, player, cli, ops, visualizer, storybook, types, lint, all',
    details: `Groups (default: all):
${Object.entries(testGroups())
  .map(([name, group]) => `  ${name.padEnd(10)} ${group.summary}`)
  .join('\n')}

Storybook plays: keep local chunks to about 60 story files per Chromium session
(see docs/agent/TESTING.md). Pass globs after --, e.g.
  tahti-ops test storybook -- src/tahti-web/Studio*.stories.tsx

Arguments after -- go to the test runner, e.g.
  tahti-ops test web -- src/views/ListenView.test.tsx`,
    passthrough: true,
    allowEmpty: true,
    run: (_parsed, argv) => {
      const dashIndex = argv.indexOf('--');
      const own = dashIndex === -1 ? argv : argv.slice(0, dashIndex);
      const extraArgs = dashIndex === -1 ? [] : argv.slice(dashIndex + 1);
      const { dryRun, args } = splitDryRun(own);
      return runTests(args, { dryRun, extraArgs });
    },
  },
  {
    path: ['e2e'],
    usage:
      'tahti-ops e2e <journeys|capture|tasks|playwright> [names…] [--env-file <path>] [--dry-run]',
    summary:
      'Run e2e: screenshot journeys, real-backend task journeys, Playwright specs',
    details: `Kinds:
  journeys [anonymous|listener|artist|admin]  Screenshot journeys on the mock app (starts a dev server)
  capture [anonymous|listener|artist|admin]   Step screenshots + HTML atlas of key routes on the built
                                              e2e-mock SPA (pnpm build:e2e-mock && pnpm preview:e2e-mock first;
                                              PLAYWRIGHT_BASE_URL, default http://localhost:5196) ->
                                              packages/tahti-web/test-results/spa-atlas/atlas.html
  tasks <listener|artist>                     Task journeys against a real backend (default beta.tahti.live);
                                              needs TAHTI_E2E_* credentials, e.g. --env-file ~/.tahti-e2e.env
  playwright [spec…]                          Playwright specs in packages/tahti-web/e2e (PLAYWRIGHT_BASE_URL)

  --env-file <path>  Load KEY=value credentials for this run only`,
    passthrough: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      const { value: envFile, rest } = takeOption(args, '--env-file');
      return runE2e(rest[0], rest.slice(1), { dryRun, envFile });
    },
  },
  {
    path: ['package', 'aur'],
    usage: 'tahti-ops package aur <version> [--no-push] [--dry-run]',
    summary:
      'Publish tahti-player-bin <version> to the AUR (PKGBUILD + .SRCINFO)',
    details: `Hashes the released player@<version> .deb, renders
packaging/aur/tahti-player-bin/PKGBUILD.template, generates .SRCINFO with
makepkg (Arch only), then commits and pushes to the AUR repo over SSH.
Run by .github/workflows/update-aur.yml after a release.

  --no-push   Render and print PKGBUILD and .SRCINFO without touching the AUR
  --dry-run   Print each step without running it`,
    passthrough: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      const push = !args.includes('--no-push');
      const rest = args.filter((arg) => arg !== '--no-push');
      const unknown = rest.find((arg) => arg.startsWith('-'));
      if (unknown) {
        throw new OpsError(`Unknown option: ${unknown}`);
      }
      return runPackageAur(rest[0], { dryRun, push });
    },
  },
  {
    path: ['snapshots'],
    usage:
      'tahti-ops snapshots <list|update> [<group>…|all] [--only <test path>] [--dry-run]',
    summary:
      'List snapshot groups or re-record them (ui, player, hifi, surfaces)',
    details: `Groups: ${Object.keys(snapshotGroups()).join(', ')}, or all.
  list                   Snapshot files per group
  update <group…|all>    Re-record, then show which snapshot files changed
  --only <test path>     Limit to one test file (one group only)

A change in packages/ui often changes player snapshots too:
  tahti-ops snapshots update ui player`,
    passthrough: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      const { value: only, rest } = takeOption(args, '--only');
      if (rest[0] === 'list') {
        return listSnapshots();
      }
      if (rest[0] === 'update') {
        return updateSnapshots(rest.slice(1), { dryRun, only });
      }
      throw new OpsError('Try: tahti-ops snapshots list | update <group…|all>');
    },
  },
  {
    path: ['storybook', 'surfaces'],
    usage:
      'tahti-ops storybook surfaces [--check|--report|--stage] [--dry-run]',
    summary: 'Regenerate or validate packages/tahti-web/STORYBOOK-SURFACES.md',
    details: `Wraps ${'scripts/generate-storybook-surfaces.mjs'} (same as pnpm storybook:surfaces).
  --check   Exit 1 when the cheat sheet is stale (CI)
  --report  Print a Markdown diff summary when stale
  --stage   Regenerate and git add the output (lint-staged)
  --dry-run Print the node command without running it`,
    passthrough: true,
    allowEmpty: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      return runStorybookSurfaces(args, { dryRun });
    },
  },
  {
    path: ['github', 'close-external-issue'],
    usage: 'tahti-ops github close-external-issue [--dry-run]',
    summary:
      'Show or validate the workflow script that closes unsolicited GitHub issues',
    details: `The runnable entry is .github/workflows/close-external-issues.yml
(issues.opened → actions/github-script → scripts/close-external-issue.cjs).
This command checks the files exist; it does not call the GitHub API.`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runGithubCloseExternalIssue({ dryRun: Boolean(values['dry-run']) }),
  },
  {
    path: ['check', 'ci'],
    usage: 'tahti-ops check ci [--dry-run]',
    summary: 'Run lint, Prettier check, and type-check (local CI gate)',
    details: `Runs, in order:
  pnpm lint
  pnpm exec prettier --check .
  pnpm type-check

  --dry-run   Print each step without running it`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) => runCheckCi({ dryRun: Boolean(values['dry-run']) }),
  },
  {
    path: ['check', 'ci-master'],
    usage: 'tahti-ops check ci-master [--limit <n>] [--strict] [--dry-run]',
    summary: 'Summarize the last master CI runs and the jobs that failed',
    details: `Calls gh run list for ci.yml on master, then gh run view for each
failed run and prints its failing jobs and steps. Needs gh (gh auth login).

  --limit <n>   Runs to look at (default ${DEFAULT_RUN_LIMIT})
  --strict      Exit 1 when any of those runs failed
  --dry-run     Print the gh call without running it`,
    options: {
      limit: { type: 'string', default: String(DEFAULT_RUN_LIMIT) },
      strict: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) => {
      const limit = Number(values.limit);
      if (!Number.isInteger(limit) || limit < 1) {
        throw new OpsError('--limit must be a positive integer');
      }
      return runCheckCiMaster({
        limit,
        strict: Boolean(values.strict),
        dryRun: Boolean(values['dry-run']),
      });
    },
  },
  {
    path: ['check', 'cdn-cors'],
    usage: 'tahti-ops check cdn-cors [--url=<url>] [--dry-run]',
    summary: 'OPTIONS a CDN URL and report Access-Control-Allow-Origin',
    details: `Dry by default with --dry-run. Useful for the audio-editor CORS leftover
on cdn.tahti.live without needing a browser session.`,
    options: {
      url: { type: 'string' },
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values, positionals }) => {
      const args = [];
      if (values.url) {
        args.push(`--url=${values.url}`);
      }
      if (values['dry-run']) {
        args.push('--dry-run');
      }
      args.push(...positionals);
      return checkCdnCors(args);
    },
  },
  {
    path: ['check', 'listen-event-retention'],
    usage: 'tahti-ops check listen-event-retention [--dry-run|--apply]',
    summary:
      'Dry report for ListenEvent/Session 90-day retention (no DB apply)',
    allowEmpty: true,
    passthrough: true,
    run: (_parsed, argv) => checkListenEventRetention(argv),
  },
  {
    path: ['check', 'csrf-mode'],
    usage: 'tahti-ops check csrf-mode [--dry-run]',
    summary: 'Report CSRF / cookie-session flags from env examples and docs',
    allowEmpty: true,
    passthrough: true,
    run: (_parsed, argv) => checkCsrfMode(argv),
  },
  {
    path: ['check', 'public-covers'],
    usage: 'tahti-ops check public-covers [--dry-run|--apply]',
    summary: 'Dry guidance for collections still on presigned cover URLs',
    allowEmpty: true,
    passthrough: true,
    run: (_parsed, argv) => checkPublicCovers(argv),
  },
  {
    path: ['check', 'public-cover-migrate'],
    usage: 'tahti-ops check public-cover-migrate [--dry-run|--apply]',
    summary:
      'Dry guidance for org migrate-public-collection-covers (no MinIO apply)',
    allowEmpty: true,
    passthrough: true,
    run: (_parsed, argv) => checkPublicCoverMigrate(argv),
  },
  {
    path: ['check', 'events-import'],
    usage: 'tahti-ops check events-import [--dry-run|--apply]',
    summary: 'Dry hint for city-events leftover fill (no prod import)',
    allowEmpty: true,
    passthrough: true,
    run: (_parsed, argv) => checkEventsImport(argv),
  },
  {
    path: ['check', 'peaks-backfill'],
    usage: 'tahti-ops check peaks-backfill [--dry-run]',
    summary: 'Dry guidance for worker backfill:row-peaks (no enqueue)',
    allowEmpty: true,
    passthrough: true,
    run: (_parsed, argv) => checkPeaksBackfill(argv),
  },
  {
    path: ['check', 'openapi-gaps'],
    usage: 'tahti-ops check openapi-gaps [--dry-run]',
    summary: 'Point at org openapi:gap-audit + triage note',
    allowEmpty: true,
    passthrough: true,
    run: (_parsed, argv) => checkOpenapiGaps(argv),
  },
  {
    path: ['check', 'grafana-host'],
    usage: 'tahti-ops check grafana-host [--url=<url>] [--dry-run]',
    summary: 'HTTP probe grafana.tahti.live (documents 502; does not fix host)',
    allowEmpty: true,
    passthrough: true,
    run: (_parsed, argv) => checkGrafanaHost(argv),
  },
  {
    path: ['check', 'prod-readiness'],
    usage: 'tahti-ops check prod-readiness [--dry-run]',
    summary:
      'One report: MinIO CORS/DR, APP_URL apex, hCaptcha, CSRF mode, DKIM',
    details: `Runs the production readiness checks and prints one OK/FAIL report:
  minio-cors / minio-dr   org assert-minio-*.sh (needs mc on the host)
  app-url                 org assert-app-url-apex.sh (STACK_ENV overrides)
  hcaptcha                packages/tahti-web/scripts/check-hcaptcha-env.mjs
  csrf                    CSRF_PROTECTION from env or stack.env (off|report|enforce)
  mail-dns                same as \`tahti-ops check mail-dns\`

Continues after a failed check so the full report still prints. Exit 1 when
any check failed. Distinct from \`check prod\` (Mixcloud / backup crons).

  --dry-run   Print the check list without running anything`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runCheckProdReadiness({ dryRun: Boolean(values['dry-run']) }),
  },
  {
    path: ['check', 'storage-usage'],
    usage: 'tahti-ops check storage-usage [--dry-run]',
    summary:
      'Plan or fetch Admin Storage usage (MinIO + R2) for the board Storage page',
    details: `Dry-run prints the GET /api/admin/storage/usage plan. A live run needs
board auth via TAHTI_API_TOKEN (Bearer) and optional TAHTI_API_BASE.

  --dry-run   Print the request plan without calling the API`,
    options: {
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runCheckStorageUsage([], { dryRun: Boolean(values['dry-run']) }),
  },
  {
    path: ['check', 'mail-dns'],
    usage: 'tahti-ops check mail-dns [--domain <name>] [--dry-run]',
    summary: 'Report whether DKIM CNAMEs at the apex point at Mailgun',
    details: `Resolves ${MAIL_DNS_SELECTORS.join(', ')}._domainkey.<domain> CNAMEs. A
target of the apex (${MAIL_DNS_DOMAIN}) means the TXT is SPF, not a DKIM key
(invite-readiness). DNS changes stay with the owner; this command only reports.

  --domain <name>   Apex domain (default ${MAIL_DNS_DOMAIN})
  --dry-run         Print the names that would be resolved`,
    options: {
      domain: { type: 'string', default: MAIL_DNS_DOMAIN },
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runCheckMailDns({
        domain: String(values.domain || MAIL_DNS_DOMAIN),
        dryRun: Boolean(values['dry-run']),
      }),
  },
  {
    path: ['registry', 'theme-pr'],
    usage: 'tahti-ops registry theme-pr [--dry-run]',
    summary:
      'Dry-run plan for theme → tahti-registry PRs (no secrets, no API calls)',
    details: `Prints the owner checklist for provisioning a GitHub App/PAT that can
open community theme PRs on janiluuk/tahti-registry, and the local dry-run
checks (sibling checkout, validators, REGISTRY.md shape). Never reads or
prints a token.

  --dry-run   Plan only (default behaviour)`,
    options: {
      'dry-run': { type: 'boolean', default: true },
    },
    run: ({ values }) => {
      const result = runRegistryThemePrPrep({
        dryRun: values['dry-run'] !== false,
      });
      console.log(result.output);
      return result.exitCode;
    },
  },
  {
    path: ['content', 'beta-cleanup'],
    usage:
      'tahti-ops content beta-cleanup [--limit <n>] [--api-base <url>] [--dry-run]',
    summary:
      'List published test-release candidates to unpublish (dry-run only)',
    details: `Fetches /api/releases/latest and lists titles that look like test
content (test / asdada / asdf / demo… / untitled). Does not unpublish;
--apply is out of scope (docs/todo/beta-content-cleanup.md).

  --limit <n>         How many latest releases to scan (default ${BETA_CLEANUP_LIMIT})
  --api-base <url>    API host (default ${BETA_API_BASE})
  --dry-run           Print the GET without calling the API`,
    options: {
      limit: { type: 'string', default: String(BETA_CLEANUP_LIMIT) },
      'api-base': { type: 'string', default: BETA_API_BASE },
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) => {
      const limit = Number(values.limit);
      if (!Number.isInteger(limit) || limit < 1) {
        throw new OpsError('--limit must be a positive integer');
      }
      return runBetaContentCleanup({
        limit,
        apiBase: values['api-base'] || BETA_API_BASE,
        dryRun: Boolean(values['dry-run']),
      });
    },
  },
  {
    path: ['check', 'rollback'],
    usage: 'tahti-ops check rollback [<ref>] [--dry-run]',
    summary:
      'Rehearse an SPA rollback as a dry run (prints the plan; never --apply)',
    details: `Runs packages/tahti-web/deploy/rollback-rehearsal.sh without --apply:
resolves the target ref, prints the real rollback commands and exits 0.
CI runs it with HEAD so the script cannot rot. Build the ref for real with
the script's --apply flag.

  <ref>       Ref to roll back to (default: the previous tahti-web commit)
  --dry-run   Print the step without running it`,
    passthrough: true,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      return runCheckRollback({ dryRun, ref: args[0] ?? null });
    },
  },
  {
    path: ['ci', 'digest'],
    usage:
      'tahti-ops ci digest [--baseline] [--gate | --gate-only] [--public-base-url <url>] [--dry-run]',
    summary:
      'Build the Vitest snapshot digest from the last test run (scripts/ci)',
    details: `Runs the CI snapshot-digest scripts locally, from the repo root:
  --baseline              First fetch master's digest into snapshot-baseline/
                          (scripts/ci/fetch-snapshot-baseline.sh ci.yml snapshot-digest;
                          needs gh and GH_TOKEN or gh auth)
  (always)                node scripts/ci/build-snapshot-digest.mjs -> snapshot-digest/
  --gate                  Then node scripts/ci/should-fail-core-tests.mjs
                          (exit 0 only when every failure is a standing snapshot)
  --gate-only             Only the gate, on a digest an earlier call built
                          (CI builds the digest, posts it, then gates)
  --public-base-url <url> Link PNGs under this URL (SNAPSHOT_DIFF_PUBLIC_BASE_URL)
  --dry-run               Print each step without running it`,
    options: {
      baseline: { type: 'boolean', default: false },
      gate: { type: 'boolean', default: false },
      'gate-only': { type: 'boolean', default: false },
      'public-base-url': { type: 'string', default: '' },
      'dry-run': { type: 'boolean', default: false },
    },
    run: ({ values }) =>
      runCiDigest({
        baseline: Boolean(values.baseline),
        gate: Boolean(values.gate),
        gateOnly: Boolean(values['gate-only']),
        publicBaseUrl: values['public-base-url'],
        dryRun: Boolean(values['dry-run']),
      }),
  },
  {
    path: ['check', 'size'],
    usage: 'tahti-ops check size [--update|--prune]',
    summary: `Fail when a source file over ${LINE_LIMIT} lines appears or grows`,
    details: `Scans packages/tahti-web/src, packages/player/src and src-tauri/src
(tests, stories, mocks and generated files excluded). Files already over the
limit are pinned in ${BASELINE_FILE} and may only shrink.
  --update   Rewrite the baseline to every file currently over the limit
  --prune    Drop pins for files now under the limit or gone`,
    options: {
      update: { type: 'boolean', default: false },
      prune: { type: 'boolean', default: false },
    },
    run: ({ values }) => {
      if (values.update && values.prune) {
        throw new OpsError('Use either --update or --prune, not both');
      }
      const mode = values.update ? 'update' : values.prune ? 'prune' : 'check';
      return runCheckSize({ mode });
    },
  },
);

COMMANDS.push(
  ...ORG_COMMANDS.map((command) => ({
    path: command.path,
    usage: command.usage,
    summary: command.summary,
    details: `${command.details}
  --dry-run   Print each step without running it`,
    passthrough: true,
    allowEmpty: command.allowEmpty,
    run: (_parsed, argv) => {
      const { dryRun, args } = splitDryRun(argv);
      return runOrgSteps(command.steps(args), { dryRun });
    },
  })),
);

const HELP = `tahti-ops — maintainer CLI (desktop, tests, e2e, snapshots, deploy, stack, env, backup, release, check, recover)

Usage:
  tahti-ops <command> [options]

Commands:
${formatCommandList()}

Product API/TUI: \`tahti\` (sibling janiluuk/tahti-cli).

${ENVIRONMENT_HELP}
`;

function formatCommandList() {
  const width = Math.max(...COMMANDS.map((command) => command.usage.length));
  return COMMANDS.map(
    (command) => `  ${command.usage.padEnd(width)}  ${command.summary}`,
  ).join('\n');
}

function commandHelp(command) {
  return `Usage: ${command.usage}

${command.summary}.

${command.details}

  -h, --help       Show this help

${ENVIRONMENT_HELP}
`;
}

function isHelpFlag(arg) {
  return arg === '--help' || arg === '-h';
}

function findCommand(argv) {
  const ranked = COMMANDS.filter((command) =>
    command.path.every((segment, index) => argv[index] === segment),
  );
  return ranked.sort((a, b) => b.path.length - a.path.length)[0] ?? null;
}

function parseCommandArgs(command, args) {
  try {
    return parseArgs({
      args,
      options: command.options ?? {},
      allowPositionals: false,
      strict: true,
    });
  } catch (error) {
    throw new OpsError(
      `${error.message}\nRun \`tahti-ops ${command.path.join(' ')} --help\` for usage.`,
    );
  }
}

function printResult(result) {
  if (result.output) {
    console.log(result.output);
  }
}

export async function main(argv) {
  if (argv.length === 0 || isHelpFlag(argv[0])) {
    console.log(HELP);
    return 0;
  }

  const command = findCommand(argv);
  if (!command) {
    const attempted = argv.filter((arg) => !arg.startsWith('-')).slice(0, 2);
    console.error(`Unknown command: ${attempted.join(' ') || argv[0]}\n`);
    console.error(HELP);
    return 1;
  }

  const args = argv.slice(command.path.length);
  if (args.some(isHelpFlag) && !command.passthrough) {
    console.log(commandHelp(command));
    return 0;
  }

  if (command.passthrough) {
    if (
      (args.length === 0 && !command.allowEmpty) ||
      (args.length === 1 && isHelpFlag(args[0])) ||
      (command.path[0] === 'deploy' && args.some(isHelpFlag))
    ) {
      console.log(commandHelp(command));
      return 0;
    }
    const result = await command.run(null, args);
    printResult(result);
    return result.exitCode;
  }

  const parsed = parseCommandArgs(command, args);
  const result = await command.run(parsed);
  printResult(result);
  return result.exitCode;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((error) => {
      if (error instanceof OpsError) {
        console.error(`Error: ${error.message}`);
      } else {
        console.error(error);
      }
      process.exit(1);
    });
}
