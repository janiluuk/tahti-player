import { OpsError, requireOrgScript } from '../paths.mjs';
import { runScript } from '../run-script.mjs';

const TARGETS = {
  secrets: { script: 'init-secrets.sh', label: 'init secrets' },
  buckets: { script: 'init-minio-buckets.sh', label: 'init buckets' },
};

export async function runInit(target, options = {}) {
  const { dryRun = false, env = process.env } = options;
  const spec = TARGETS[target];
  if (!spec) {
    throw new OpsError(`Unknown init target: ${target}`);
  }
  return runScript(requireOrgScript(spec.script, env), [], {
    dryRun,
    env,
    label: spec.label,
  });
}
