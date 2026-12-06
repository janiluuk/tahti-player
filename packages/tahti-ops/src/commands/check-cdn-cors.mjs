import { spawnSync } from 'node:child_process';

const DEFAULT_URL = 'https://cdn.tahti.live/';

export async function checkCdnCors(args = []) {
  const dryRun = args.includes('--dry-run');
  const urlArg = args.find((arg) => arg.startsWith('--url='));
  const url = urlArg ? urlArg.slice('--url='.length) : DEFAULT_URL;
  if (dryRun) {
    return {
      ok: true,
      output: `dry-run: would OPTIONS ${url} and print Access-Control-Allow-Origin`,
    };
  }
  const result = spawnSync(
    'curl',
    [
      '-sS',
      '-o',
      '/dev/null',
      '-D',
      '-',
      '-X',
      'OPTIONS',
      '-H',
      'Origin: https://tahti.live',
      '-H',
      'Access-Control-Request-Method: GET',
      url,
    ],
    { encoding: 'utf8' },
  );
  if (result.error) {
    return { ok: false, output: String(result.error) };
  }
  const headers = result.stdout ?? '';
  const allow = headers
    .split(/\r?\n/)
    .find((line) => /^access-control-allow-origin:/i.test(line));
  return {
    ok: Boolean(allow),
    output: allow
      ? `CDN CORS: ${allow.trim()} (OPTIONS ${url})`
      : `CDN CORS: no Access-Control-Allow-Origin on OPTIONS ${url}\n${headers.slice(0, 500)}`,
  };
}
