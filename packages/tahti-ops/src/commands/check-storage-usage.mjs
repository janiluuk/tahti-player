import { OpsError } from '../paths.mjs';

const DEFAULT_API =
  process.env.TAHTI_API_BASE?.replace(/\/$/, '') ?? 'https://api.tahti.live';

/**
 * Dry-run (and optional live GET) for Admin Storage usage snapshots.
 * Live call needs a board session cookie/token; dry-run only prints the plan.
 */
export async function runCheckStorageUsage(args = [], { dryRun = false } = {}) {
  const apiBase = DEFAULT_API;
  const path = '/api/admin/storage/usage';
  const url = `${apiBase}${path}`;
  const lines = [
    'Storage usage snapshot',
    `- GET ${url}`,
    '- Expects board auth (cookie or Authorization).',
    '- Response feeds Admin → Storage backends (MinIO + R2).',
    '- When tokens are missing the API may return empty minio[] and r2.configured=false.',
  ];
  if (dryRun) {
    return {
      exitCode: 0,
      output: `dry-run: check storage-usage — ${lines.join('\n')}`,
    };
  }
  const unknown = args.find((arg) => arg.startsWith('-'));
  if (unknown) {
    throw new OpsError(`Unknown option: ${unknown}`);
  }
  const headers = { Accept: 'application/json' };
  if (process.env.TAHTI_API_TOKEN) {
    headers.Authorization = `Bearer ${process.env.TAHTI_API_TOKEN}`;
  }
  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new OpsError(
      `storage-usage → ${response.status} ${response.statusText} (${url})`,
    );
  }
  const body = await response.json();
  const minio = Array.isArray(body?.minio) ? body.minio.length : 0;
  const r2 = body?.r2?.configured ? 'configured' : 'missing tokens';
  return {
    exitCode: 0,
    output: `storage-usage ok: ${minio} MinIO backend(s), R2 ${r2}`,
  };
}
