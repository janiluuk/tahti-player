export const DEFAULT_API_BASE = 'https://api.tahti.live';
export const DEFAULT_LIMIT = 50;

export const BETA_TITLE_PATTERNS = [
  /^test$/i,
  /^asdada$/i,
  /^asdf/i,
  /^demo\b/i,
  /^untitled$/i,
];

export function isBetaCleanupCandidate(title) {
  const trimmed = String(title ?? '').trim();
  if (!trimmed) {
    return false;
  }
  return BETA_TITLE_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function planBetaContentCleanup(releases = [], { apiBase, limit } = {}) {
  const candidates = releases.filter((row) =>
    isBetaCleanupCandidate(row.title ?? row.name),
  );
  const header = apiBase
    ? `Beta content cleanup (dry-run): ${apiBase}/api/releases/latest?limit=${limit}`
    : 'Beta content cleanup (dry-run)';
  if (candidates.length === 0) {
    return {
      candidates,
      output: `${header}\nNo matching titles (test / asdada / asdf / demo / untitled).`,
    };
  }
  return {
    candidates,
    output: [
      header,
      `Would unpublish ${candidates.length} release(s) (no changes made):`,
      ...candidates.map((row) => {
        const artist = row.artistUsername || row.artistDisplayName || 'unknown';
        const id = row.id ?? row.slug ?? '?';
        const title = row.title ?? row.name;
        return `- ${title} (${artist}) id=${id}`;
      }),
      'Apply stays owner-side; this command only lists.',
    ].join('\n'),
  };
}

/** Parse `/api/releases/latest` JSON into a release list (empty when shape is wrong). */
export function parseLatestReleasesBody(body) {
  if (Array.isArray(body?.releases)) {
    return body.releases;
  }
  if (Array.isArray(body?.data?.releases)) {
    return body.data.releases;
  }
  if (Array.isArray(body?.data)) {
    return body.data;
  }
  if (Array.isArray(body)) {
    return body;
  }
  return [];
}

export async function defaultFetchLatest(apiBase, limit, fetchImpl = fetch) {
  const url = `${apiBase.replace(/\/$/, '')}/api/releases/latest?limit=${limit}`;
  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new Error(`GET ${url} → ${response.status}`);
  }
  const body = await response.json();
  return parseLatestReleasesBody(body);
}

/** List published test-release candidates (dry-run only; no --apply). */
export async function runBetaContentCleanup({
  dryRun = false,
  apiBase = DEFAULT_API_BASE,
  limit = DEFAULT_LIMIT,
  releases = null,
  fetchLatest = defaultFetchLatest,
} = {}) {
  if (dryRun) {
    return {
      exitCode: 0,
      output: `dry-run: content beta-cleanup — GET ${apiBase.replace(/\/$/, '')}/api/releases/latest?limit=${limit}`,
    };
  }
  const list = releases ?? (await fetchLatest(apiBase, limit));
  const plan = planBetaContentCleanup(list, { apiBase, limit });
  return { exitCode: 0, output: plan.output };
}

export const runBetaCleanup = runBetaContentCleanup;
