#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(scriptDirectory, '..', 'src');
const allowlistPath = path.join(scriptDirectory, 'raw-fetch-allowlist.txt');

const FETCH_RE = /\bfetch\s*\(/;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'e2e') {
        continue;
      }
      walk(full, out);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry.name)) {
      continue;
    }
    if (/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) {
      continue;
    }
    out.push(full);
  }
  return out;
}

function sitesInFile(file) {
  const packageRoot = path.resolve(scriptDirectory, '..');
  const repoRoot = path.resolve(packageRoot, '..', '..');
  const rel = path.relative(repoRoot, file);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const hits = [];
  lines.forEach((line, index) => {
    const stripped = line.trim();
    if (stripped.startsWith('//') || stripped.startsWith('*')) {
      return;
    }
    if (FETCH_RE.test(line)) {
      hits.push(`${rel.replaceAll('\\', '/')}:${index + 1}`);
    }
  });
  return hits;
}

const allow = new Set(
  fs
    .readFileSync(allowlistPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#')),
);

const found = walk(srcRoot).flatMap(sitesInFile);
const unexpected = found.filter((site) => !allow.has(site));
const missing = [...allow].filter((site) => !found.includes(site));

if (unexpected.length > 0) {
  console.error(
    'New raw fetch( call sites outside packages/tahti-web/scripts/raw-fetch-allowlist.txt:\n' +
      unexpected.map((site) => `  ${site}`).join('\n') +
      '\nUse requestJson / client-request instead, or add the site to the allowlist with a reason in the PR.',
  );
  process.exit(1);
}

if (missing.length > 0) {
  console.error(
    'Stale raw-fetch allowlist entries (file/line no longer matches):\n' +
      missing.map((site) => `  ${site}`).join('\n') +
      '\nRegenerate with: node packages/tahti-web/scripts/check-raw-fetch-allowlist.mjs --write',
  );
  process.exit(1);
}

console.log(`raw-fetch allowlist OK (${found.length} sites).`);
