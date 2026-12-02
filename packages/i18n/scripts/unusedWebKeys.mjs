import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
const SOURCE_EXTENSIONS = /\.(ts|tsx|mts|mjs|js|jsx)$/;
const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  '.turbo',
  'locales',
]);

/**
 * Key prefixes built at runtime from data (e.g. `t(\`helpHub.groups.${id}\`)`)
 * that the template-literal scan cannot see, or that it sees under a different
 * spelling. Every key under one of these counts as used.
 */
export const DYNAMIC_KEY_ALLOWLIST = [
  // lib/seo.ts childTitle(): `${childNamespace}.${camel}` page titles.
  'studio.',
  'adminPages.',
];

/**
 * @param {unknown} value
 * @param {string} [prefix]
 * @returns {string[]}
 */
export function collectKeys(value, prefix = '') {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([key, nested]) =>
      collectKeys(nested, prefix ? `${prefix}.${key}` : key),
    );
  }
  return prefix ? [prefix] : [];
}

/**
 * Prefixes of keys built from template literals: `` `sortSounds.mode.${m}` ``
 * yields `sortSounds.mode.` and `` `library.tab${name}` `` yields `library.tab`.
 *
 * @param {string} source
 * @returns {string[]}
 */
export function findDynamicPrefixes(source) {
  const prefixes = new Set();
  for (const match of source.matchAll(
    /`(?:web:|admin:)?([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]*)+)\$\{/g,
  )) {
    prefixes.add(match[1]);
  }
  return [...prefixes];
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * @param {{ keys: string[]; source: string; allowlist?: string[] }} input
 * @returns {string[]} keys (without a namespace prefix) that no source references.
 */
export function findUnusedWebKeys({
  keys,
  source,
  allowlist = DYNAMIC_KEY_ALLOWLIST,
}) {
  const dynamic = [...findDynamicPrefixes(source), ...allowlist];
  const quotedTokens = new Set();
  for (const match of source.matchAll(
    /['"`](?:web:|admin:)?([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+)['"`]/g,
  )) {
    quotedTokens.add(match[1]);
  }
  return keys.filter((key) => {
    const base = key.replace(PLURAL_SUFFIX, '');
    if (quotedTokens.has(key) || quotedTokens.has(base)) {
      return false;
    }
    if (dynamic.some((prefix) => base.startsWith(prefix))) {
      return false;
    }
    return !new RegExp(`['"\`:]${escapeRegExp(base)}['"\`]`).test(source);
  });
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
export function listSourceFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) {
      continue;
    }
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      files.push(...listSourceFiles(path));
    } else if (SOURCE_EXTENSIONS.test(entry)) {
      files.push(path);
    }
  }
  return files;
}

/**
 * @param {string} repoRoot
 * @returns {string[]} unused keys qualified by namespace (`web.x`, `admin.y`)
 */
export function reportUnusedWebKeys(repoRoot) {
  const packagesDir = join(repoRoot, 'packages');
  const sourceDirs = readdirSync(packagesDir)
    .map((name) => join(packagesDir, name, 'src'))
    .filter((dir) => {
      try {
        return statSync(dir).isDirectory();
      } catch {
        return false;
      }
    });
  const source = sourceDirs
    .flatMap(listSourceFiles)
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
  const locales = join(packagesDir, 'i18n/src/locales');
  const catalogs = {
    web: JSON.parse(readFileSync(join(locales, 'en_US.json'), 'utf8')).web,
    admin: JSON.parse(readFileSync(join(locales, 'admin/en_US.json'), 'utf8')),
  };
  return Object.entries(catalogs).flatMap(([namespace, catalog]) =>
    findUnusedWebKeys({ keys: collectKeys(catalog), source }).map(
      (key) => `${namespace}.${key}`,
    ),
  );
}
