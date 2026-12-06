import { spawnSync } from 'node:child_process';

const DEFAULT_URL = 'https://grafana.tahti.live/';

/** HTTP probe for grafana.tahti.live. Documents 502 vs CSP; does not fix the host. */
export async function checkGrafanaHost(args = []) {
  const dryRun = args.includes('--dry-run');
  const urlArg = args.find((arg) => arg.startsWith('--url='));
  const url = urlArg ? urlArg.slice('--url='.length) : DEFAULT_URL;
  if (dryRun) {
    return {
      ok: true,
      output: `dry-run: would GET ${url} and print status (expect 502 while openresty is down)`,
    };
  }
  const result = spawnSync(
    'curl',
    ['-sS', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '15', url],
    { encoding: 'utf8' },
  );
  if (result.error) {
    return { ok: false, output: String(result.error) };
  }
  const code = (result.stdout ?? '').trim();
  const note =
    code === '502'
      ? 'Host returns 502 — Admin Grafana embed cannot load until openresty is fixed (CSP already allows grafana.tahti.live).'
      : code === '200'
        ? 'Host answers 200 — re-check the Admin Overview embed.'
        : `Unexpected status ${code}.`;
  return {
    ok: true,
    output: `grafana host probe: HTTP ${code} (${url})\n${note}`,
  };
}
