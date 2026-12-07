import { OpsError, requireOrgScript, resolveOrgRoot } from '../paths.mjs';
import { runProgram, runScript, runSteps } from '../run-script.mjs';

/**
 * Commands that wrap one or more tahti-org `scripts/` entrypoints. Each
 * `steps(args)` validates the arguments and returns the scripts to run, in
 * order; the sibling scripts keep their own env, credential and safety checks.
 *
 * @typedef {{ script: string, args?: string[], label: string }} OrgStep
 * @typedef {{
 *   path: string[],
 *   usage: string,
 *   summary: string,
 *   details: string,
 *   allowEmpty?: boolean,
 *   steps: (args: string[]) => OrgStep[],
 * }} OrgCommand
 */

/**
 * Splits args into allowed flags and positionals, rejecting anything else.
 * @param {string[]} args
 * @param {{ flags?: string[], positionals?: string[], minPositionals?: number }} shape
 */
export function parseShape(args, shape) {
  const { flags = [], positionals = [], minPositionals = 0 } = shape;
  const chosen = [];
  const values = [];
  for (const arg of args) {
    if (arg.startsWith('-')) {
      if (!flags.includes(arg)) {
        throw new OpsError(`Unknown option: ${arg}`);
      }
      chosen.push(arg);
    } else {
      values.push(arg);
    }
  }
  if (values.length > positionals.length) {
    throw new OpsError(`Unexpected argument: ${values[positionals.length]}`);
  }
  if (values.length < minPositionals) {
    throw new OpsError(
      `Missing ${positionals.slice(values.length, minPositionals).join(' ')}`,
    );
  }
  return { flags: chosen, values };
}

const single =
  (script, label, shape = {}) =>
  (args) => {
    const { flags, values } = parseShape(args, shape);
    const passed = [...flags, ...values];
    return [
      {
        script,
        args: passed,
        label: passed.length ? `${label} ${passed.join(' ')}` : label,
      },
    ];
  };

const DESIGN_CHECKS = {
  routes: {
    script: 'design-conformance-routes.sh',
    label: 'check design routes',
  },
};

/** @type {OrgCommand[]} */
export const ORG_COMMANDS = [
  {
    path: ['backup', 'drill'],
    usage: 'tahti-ops backup drill [--dry-run]',
    summary: 'Timed backup drill: restore-test, then backup status',
    details: `Wraps backup-drill.sh. Run as root on the Swarm manager; passes when the
restore test succeeds and the newest backup is under 26h old.`,
    allowEmpty: true,
    steps: single('backup-drill.sh', 'backup drill'),
  },
  {
    path: ['backup', 'crons'],
    usage: 'tahti-ops backup crons [--dry-run]',
    summary: 'Install the Tahti cron jobs (backups, age check, restore test)',
    details: `Wraps install-crons.sh. Run as root on the production node; overwrites the
existing tahti cron files.`,
    allowEmpty: true,
    steps: single('install-crons.sh', 'backup crons'),
  },
  {
    path: ['backup', 'restore'],
    usage: 'tahti-ops backup restore [<backup-key>] [--dry-run]',
    summary:
      'Restore Postgres from a MinIO backup (drops the live data; incident only)',
    details: `Wraps restore-postgres.sh. Without a key it lists the latest 10 backups and
asks which one; it always asks for confirmation before restoring.
  <backup-key>  e.g. pg/20260519-030000.sql.gz`,
    allowEmpty: true,
    steps: single('restore-postgres.sh', 'backup restore', {
      positionals: ['<backup-key>'],
    }),
  },
  {
    path: ['backup', 'snapshot'],
    usage: 'tahti-ops backup snapshot [--dry-run]',
    summary:
      'Snapshot Postgres before a destructive change (migration, volume resize)',
    details: `Wraps pre-destructive-db-snapshot.sh. Writes pg/pre-op-<timestamp>.sql.gz to
MinIO when mc is configured, otherwise ./backups/ in the tahti-org checkout.
PG_CONTAINER overrides the Postgres container name.`,
    allowEmpty: true,
    steps: single('pre-destructive-db-snapshot.sh', 'backup snapshot'),
  },
  {
    path: ['release', 'tag'],
    usage: 'tahti-ops release tag [--dry-run]',
    summary: 'Print the next dated server release tag (YYYY-MM-DD-<build>)',
    details: 'Wraps next-release-tag.sh (reads the existing git tags).',
    allowEmpty: true,
    steps: single('next-release-tag.sh', 'release tag'),
  },
  {
    path: ['release', 'changelog'],
    usage:
      'tahti-ops release changelog <tag> <sha> [<previous-tag>] [--dry-run]',
    summary: 'Print release notes (Markdown) for a dated server build tag',
    details: `Wraps release-changelog.sh: GitHub generate-notes when gh is available,
otherwise git log since the previous tag.`,
    steps: single('release-changelog.sh', 'release changelog', {
      positionals: ['<tag>', '<sha>', '<previous-tag>'],
      minPositionals: 2,
    }),
  },
  {
    path: ['release', 'meta'],
    usage: 'tahti-ops release meta [github] [--dry-run]',
    summary: 'Print release metadata (TAG DATE BUILD NAME) for CI',
    details: `Wraps release-meta.sh.
  (none)   Print export lines (eval "$(tahti-ops release meta)")
  github   Append key=value lines to GITHUB_OUTPUT`,
    allowEmpty: true,
    steps: (args) => {
      const { values } = parseShape(args, { positionals: ['github'] });
      if (values[0] && values[0] !== 'github') {
        throw new OpsError(`Unknown release meta mode: ${values[0]}`);
      }
      return single('release-meta.sh', 'release meta', {
        positionals: ['github'],
      })(args);
    },
  },
  ...[
    [
      'prod',
      'check-prod-readiness.sh',
      'Production readiness: Mixcloud, backup crons, bounce secret',
    ],
    [
      'mixcloud',
      'check-mixcloud-prod.sh',
      'Verify Mixcloud OAuth is configured for production (not stub mode)',
    ],
    [
      'revelator',
      'check-revelator-prod.sh',
      'Verify the Revelator distribution secret and worker mount',
    ],
    [
      'distribution',
      'check-distribution-prod.sh',
      'Verify distribution integrations (Mixcloud + Revelator)',
    ],
  ].map(([name, script, summary]) => ({
    path: ['check', name],
    usage: `tahti-ops check ${name} [--dry-run]`,
    summary,
    details: `Wraps ${script}. Run on the Swarm manager; STACK_ENV overrides the
stack.env path. Read-only.`,
    allowEmpty: true,
    steps: single(script, `check ${name}`),
  })),
  {
    path: ['check', 'minio-dr'],
    usage: 'tahti-ops check minio-dr [--strict] [--dry-run]',
    summary: 'Is the MinIO DR alias set and do mirrors match the primary?',
    details: `Wraps assert-minio-dr.sh. Run on the production host with mc configured.
Read-only; SRC_ALIAS, DST_ALIAS and LOCAL_MIRROR_DIR override the defaults.
  --strict   Exit 1 on a missing alias or count drift`,
    allowEmpty: true,
    steps: single('assert-minio-dr.sh', 'check minio-dr', {
      flags: ['--strict'],
    }),
  },
  {
    path: ['check', 'minio-cors'],
    usage: 'tahti-ops check minio-cors [--dry-run]',
    summary: 'Does the tahti bucket allow browser originals uploads (CORS)?',
    details: `Wraps assert-minio-cors.sh. Run on the production host with mc configured.
Read-only; MINIO_TARGET overrides tahti/tahti.`,
    allowEmpty: true,
    steps: single('assert-minio-cors.sh', 'check minio-cors'),
  },
  {
    path: ['check', 'app-url'],
    usage: 'tahti-ops check app-url [<stack.env>] [--dry-run]',
    summary: 'Is APP_URL the apex https://tahti.live (SEO / OG hosts)?',
    details: `Wraps assert-app-url-apex.sh. Pass a stack.env path, or leave blank for
the checkout's infra/stack.env. Read-only.`,
    allowEmpty: true,
    steps: single('assert-app-url-apex.sh', 'check app-url', {
      positionals: ['<stack.env>'],
    }),
  },
  {
    path: ['check', 'tor'],
    usage: 'tahti-ops check tor [--sync] [--dry-run]',
    summary: 'Fail when the bundled Tor exit list is empty or stale',
    details: `Wraps check-tor-exit-list-fresh.mjs.
  --sync   First refresh the bundled list (sync-tor-exit-list.mjs, needs network)`,
    allowEmpty: true,
    steps: (args) => {
      const { flags } = parseShape(args, { flags: ['--sync'] });
      const check = {
        script: 'check-tor-exit-list-fresh.mjs',
        label: 'check tor',
      };
      return flags.includes('--sync')
        ? [{ script: 'sync-tor-exit-list.mjs', label: 'sync tor list' }, check]
        : [check];
    },
  },
  {
    path: ['check', 'design'],
    usage: 'tahti-ops check design [routes] [--dry-run]',
    summary: 'Design conformance: print the reference → route map',
    details: `Checks (default: routes):
  routes  design-conformance-routes.sh (print reference → route map)`,
    allowEmpty: true,
    steps: (args) => {
      const { values } = parseShape(args, { positionals: ['<check>'] });
      const names = values.length ? values : ['routes'];
      return names.map((name) => {
        const spec = DESIGN_CHECKS[name];
        if (!spec) {
          throw new OpsError(
            `Unknown design check: ${name} (try: ${Object.keys(DESIGN_CHECKS).join(', ')})`,
          );
        }
        return spec;
      });
    },
  },
  {
    path: ['load', 'channel'],
    usage:
      'tahti-ops load channel [<manifest-url>] [<listeners>] [<requests>] [--dry-run]',
    summary: 'Concurrent HLS manifest load test against one channel',
    details: `Wraps channel-load-test.sh.
Example: tahti-ops load channel http://localhost:15011/hls/demo/master.m3u8 25 4
Point it at a local stack, not production.`,
    allowEmpty: true,
    steps: single('channel-load-test.sh', 'load channel', {
      positionals: ['<manifest-url>', '<listeners>', '<requests>'],
    }),
  },
  {
    path: ['load', 'editor'],
    usage: 'tahti-ops load editor [<minutes>] [--dry-run]',
    summary: 'Benchmark FFmpeg trim/fade/loudnorm on a synthesized long WAV',
    details: 'Wraps editor-load-test.sh (needs ffmpeg and ffprobe).',
    allowEmpty: true,
    steps: single('editor-load-test.sh', 'load editor', {
      positionals: ['<minutes>'],
    }),
  },
  {
    path: ['docker', 'cleanup'],
    usage: 'tahti-ops docker cleanup [--ci] [--dry-run]',
    summary:
      'Reclaim Docker build cache and dangling images (never running containers)',
    details: `Wraps docker-disk-cleanup.sh.
  --ci   Remove leftover CI / e2e containers instead (ci-docker-cleanup.sh)`,
    allowEmpty: true,
    steps: (args) => {
      const { flags } = parseShape(args, { flags: ['--ci'] });
      return flags.includes('--ci')
        ? [{ script: 'ci-docker-cleanup.sh', label: 'docker cleanup --ci' }]
        : [{ script: 'docker-disk-cleanup.sh', label: 'docker cleanup' }];
    },
  },
  {
    path: ['dev', 'setup'],
    usage: 'tahti-ops dev setup [--dry-run]',
    summary: 'First-time tahti-org developer setup (prerequisites, env, deps)',
    details: 'Wraps dev-setup.sh in the tahti-org checkout.',
    allowEmpty: true,
    steps: single('dev-setup.sh', 'dev setup'),
  },
  {
    path: ['recover', 'radio'],
    usage: 'tahti-ops recover radio [--selects] [--dry-run]',
    summary: 'Bring Tahti Radio back up on the production host',
    details: `Wraps recover-tahti-radio.sh. Run on the production host. Clears the
watchdog restart counter, then respawns Liquidsoap.
  --selects   Also recover Tahti Selects`,
    allowEmpty: true,
    steps: single('recover-tahti-radio.sh', 'recover radio', {
      flags: ['--selects'],
    }),
  },
  {
    path: ['recover', 'transcodes'],
    usage: 'tahti-ops recover transcodes [--list-only] [--dry-run]',
    summary: 'List and re-queue sounds stuck in PENDING / PROCESSING',
    details: `Wraps recover-stuck-sound-transcodes.sh (board admin API; needs
TAHTI_BOARD_EMAIL and TAHTI_BOARD_PASSWORD; API_BASE overrides the host).
  --list-only   Only list the stuck sounds`,
    allowEmpty: true,
    steps: single('recover-stuck-sound-transcodes.sh', 'recover transcodes', {
      flags: ['--list-only'],
    }),
  },
  {
    path: ['recover', 'peaks'],
    usage: 'tahti-ops recover peaks [--slug <channel>] [--enqueue] [--dry-run]',
    summary: 'Count READY sounds missing waveform peaks; optionally re-queue',
    details: `Wraps peaks-gap-audit.mjs (needs DATABASE_URL and REDIS_URL for the stack).
Counts only unless --enqueue is given.
  --slug <channel>   Limit to one channel
  --enqueue          Queue the waveform job for the sounds missing peaks`,
    allowEmpty: true,
    steps: (args) => {
      const passed = [];
      for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];
        if (arg === '--enqueue') {
          passed.push(arg);
        } else if (arg === '--slug') {
          const slug = args[index + 1];
          if (!slug || slug.startsWith('-')) {
            throw new OpsError('Missing <channel> after --slug');
          }
          passed.push(arg, slug);
          index += 1;
        } else {
          throw new OpsError(`Unknown option: ${arg}`);
        }
      }
      return [
        {
          script: 'peaks-gap-audit.mjs',
          args: passed,
          label: passed.length
            ? `recover peaks ${passed.join(' ')}`
            : 'recover peaks',
        },
      ];
    },
  },
  {
    path: ['recover', 'release-peaks'],
    usage:
      'tahti-ops recover release-peaks [--slug <user|channel>] [--smart-link <slug>] [--enqueue] [--dry-run]',
    summary:
      'Count READY release tracks missing waveform peaks; optionally re-queue',
    details: `Wraps release-track-peaks-gap-audit.mjs (needs DATABASE_URL and REDIS_URL).
Counts only unless --enqueue is given.
  --slug <user|channel>  Limit to one artist
  --smart-link <slug>    Limit to one /r/<slug> release
  --enqueue              Queue backfill-release-track-peaks for up to 48 tracks`,
    allowEmpty: true,
    steps: (args) => {
      const passed = [];
      for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];
        if (arg === '--enqueue') {
          passed.push(arg);
        } else if (arg === '--slug' || arg === '--smart-link') {
          const value = args[index + 1];
          if (!value || value.startsWith('-')) {
            throw new OpsError(`Missing value after ${arg}`);
          }
          passed.push(arg, value);
          index += 1;
        } else {
          throw new OpsError(`Unknown option: ${arg}`);
        }
      }
      return [
        {
          script: 'release-track-peaks-gap-audit.mjs',
          args: passed,
          label: passed.length
            ? `recover release-peaks ${passed.join(' ')}`
            : 'recover release-peaks',
        },
      ];
    },
  },
  {
    path: ['content', 'vary-beta-pages'],
    usage: 'tahti-ops content vary-beta-pages [--apply] [--dry-run]',
    summary:
      'Give beta artists distinct page layouts, preset covers and avatars',
    details: `Wraps vary-beta-artist-pages.sh (needs DATABASE_URL for the target database).
Lists the changes per @beta.tahti.live artist unless --apply is given.
  --apply   Write the layouts, covers and avatars`,
    allowEmpty: true,
    steps: single('vary-beta-artist-pages.sh', 'content vary-beta-pages', {
      flags: ['--apply'],
    }),
  },
  {
    path: ['recover', 'bullmq'],
    usage: 'tahti-ops recover bullmq [--yes] [--dry-run]',
    summary: 'Batch-delete finished BullMQ job records from the media queue',
    details: `Wraps trim-bullmq-backlog.sh. Runs a test batch and asks before the full run.
TRIM_HOST overrides the ssh host; SSH_VIA_NC=1 connects through nc.
  --yes   Skip the confirmation prompt`,
    allowEmpty: true,
    steps: single('trim-bullmq-backlog.sh', 'recover bullmq', {
      flags: ['--yes'],
    }),
  },
  {
    path: ['recover', 'media'],
    usage: 'tahti-ops recover media [--skip-transcode] [--dry-run]',
    summary:
      'Rebuild only the stack worker, cron-runner and remote transcode worker',
    details: `Wraps redeploy-media-workers.sh (DEPLOY_HOST overrides the host). Use instead of
a full \`tahti-ops deploy stack\` after worker or cron fixes.
  --skip-transcode   Leave the remote transcode worker alone`,
    allowEmpty: true,
    steps: single('redeploy-media-workers.sh', 'recover media', {
      flags: ['--skip-transcode'],
    }),
  },
];

/**
 * `stack smoke --unified [--prod|--e2e|--seed|--all]` runs unified-smoke.sh;
 * plain `stack smoke` keeps stack-smoke.sh.
 * @param {string[]} args
 * @returns {OrgStep[]}
 */
export function unifiedSmokeSteps(args) {
  const { flags } = parseShape(args, {
    flags: ['--prod', '--e2e', '--seed', '--all'],
  });
  return [
    {
      script: 'unified-smoke.sh',
      args: flags,
      label: ['stack smoke --unified', ...flags].join(' '),
    },
  ];
}

/**
 * Runs the steps in order and stops at the first failure. `.mjs` scripts run
 * with node from the tahti-org root (they resolve paths from there).
 * @param {OrgStep[]} steps
 * @param {{ dryRun?: boolean, env?: NodeJS.ProcessEnv }} [options]
 */
export function runOrgSteps(steps, options = {}) {
  const { dryRun = false, env = process.env } = options;
  const resolved = steps.map((step) => ({
    ...step,
    path: requireOrgScript(step.script, env),
  }));
  return runSteps(
    resolved.map((step) => () => {
      const args = step.args ?? [];
      if (step.script.endsWith('.mjs')) {
        return runProgram('node', [step.path, ...args], {
          dryRun,
          cwd: resolveOrgRoot(env),
          env: { ...env, TAHTI_OPS_QUIET: '1' },
          label: step.label,
        });
      }
      return runScript(step.path, args, { dryRun, env, label: step.label });
    }),
    { dryRun },
  );
}
