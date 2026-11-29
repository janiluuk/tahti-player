import { OpsError, requireOrgScript } from '../paths.mjs';
import { runScript } from '../run-script.mjs';

const ACTIONS = {
  run: { argument: 'all', label: 'backup run' },
  postgres: { argument: 'postgres', label: 'backup postgres' },
  minio: { argument: 'minio', label: 'backup minio' },
  'restore-test': {
    argument: 'restore-test',
    label: 'backup restore-test',
  },
  status: { argument: 'status', label: 'backup status' },
};

export function backupActions() {
  return Object.keys(ACTIONS);
}

export async function runBackup(action, options = {}) {
  const { dryRun = false, env = process.env } = options;
  const spec = ACTIONS[action];
  if (!spec) {
    throw new OpsError(
      `Unknown backup action: ${action} (try: ${backupActions().join(', ')})`,
    );
  }
  const scriptPath = requireOrgScript('backup.sh', env);
  return runScript(scriptPath, [spec.argument], {
    dryRun,
    env,
    label: spec.label,
  });
}

export function runBackupStatus(options = {}) {
  return runBackup('status', options);
}
