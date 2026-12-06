/** Report CSRF / cookie-session flags from env examples and docs. No prod flip. */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { playerRoot, resolveOrgRoot } from '../paths.mjs';

const FLAG_RE =
  /\b(CSRF_PROTECTION|VITE_AUTH_PREFER_TOKENS|VITE_AUTH_DROP_COOKIE_SESSION)\b\s*[=:]\s*([^\s#]+)/g;

function scanFile(path) {
  if (!existsSync(path)) {
    return [];
  }
  const text = readFileSync(path, 'utf8');
  const found = [];
  for (const match of text.matchAll(FLAG_RE)) {
    found.push(`${match[1]}=${match[2]} (${path})`);
  }
  return found;
}

export async function checkCsrfMode(args = []) {
  const root = playerRoot();
  const org = resolveOrgRoot();
  const candidates = [
    join(root, 'packages/tahti-web/.env.example'),
    join(root, 'packages/tahti-web/deploy/README.md'),
    join(org, 'infra/stack.env.example'),
    join(org, 'docs/technical/csrf-and-session-cookies.md'),
  ];
  const hits = candidates.flatMap(scanFile);
  const lines = [
    'CSRF / cookie-session mode report (examples + docs only; no live host):',
    ...(hits.length > 0
      ? hits
      : ['(no flag assignments found in scanned files)']),
    args.includes('--dry-run')
      ? 'dry-run: scan only.'
      : 'Flip CSRF report→enforce and cookie cutover only with an owner go-ahead.',
  ];
  return { ok: true, output: lines.join('\n') };
}
