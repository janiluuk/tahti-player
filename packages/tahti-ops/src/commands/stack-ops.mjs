import { OpsError, requireOrgScript } from '../paths.mjs';
import { runScript } from '../run-script.mjs';

const OPERATIONS = {
  status: { script: 'status-monitor.sh', label: 'stack status' },
  screenshots: {
    script: 'stack-screenshots.sh',
    label: 'stack screenshots',
  },
};

export async function runStackOperation(operation, options = {}) {
  const { dryRun = false, env = process.env } = options;
  const spec = OPERATIONS[operation];
  if (!spec) {
    throw new OpsError(`Unknown stack operation: ${operation}`);
  }
  return runScript(requireOrgScript(spec.script, env), [], {
    dryRun,
    env,
    label: spec.label,
  });
}
