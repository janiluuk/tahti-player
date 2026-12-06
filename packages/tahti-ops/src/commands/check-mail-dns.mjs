import { promises as dns } from 'node:dns';

export const DEFAULT_DOMAIN = 'tahti.live';
export const DEFAULT_SELECTORS = ['mailo', 'k1'];

const APEX_TARGETS = new Set(['tahti.live', 'tahti.live.']);

function normalizeTarget(target) {
  return String(target ?? '')
    .trim()
    .replace(/\.$/, '')
    .toLowerCase();
}

export function classifyDkimTarget(target, domain = DEFAULT_DOMAIN) {
  const host = normalizeTarget(target);
  if (!host) {
    return {
      ok: false,
      status: 'missing',
      detail: 'no CNAME',
    };
  }
  const apex = normalizeTarget(domain);
  if (host === apex || APEX_TARGETS.has(`${host}.`) || APEX_TARGETS.has(host)) {
    return {
      ok: false,
      status: 'apex',
      detail: `CNAME → ${host} (apex SPF, not a DKIM key)`,
    };
  }
  if (host.includes('mailgun')) {
    return {
      ok: true,
      status: 'mailgun',
      detail: `CNAME → ${host}`,
    };
  }
  return {
    ok: false,
    status: 'unexpected',
    detail: `CNAME → ${host} (expected a Mailgun DKIM host)`,
  };
}

async function defaultResolveCname(name) {
  try {
    return await dns.resolveCname(name);
  } catch (error) {
    if (error && (error.code === 'ENODATA' || error.code === 'ENOTFOUND')) {
      return [];
    }
    throw error;
  }
}

export function formatMailDnsReport(results, { domain = DEFAULT_DOMAIN } = {}) {
  const lines = [
    `DKIM CNAME check for @${domain} (selector → target)`,
    'Owner must fix DNS at the registrar / Mailgun; this command only reports.',
  ];
  let failed = 0;
  for (const row of results) {
    const mark = row.ok ? 'OK  ' : 'FAIL';
    if (!row.ok) {
      failed += 1;
    }
    lines.push(`${mark} ${row.selector}._domainkey.${domain}: ${row.detail}`);
  }
  if (failed > 0) {
    lines.push(
      `Fix: point each FAIL selector at Mailgun's DKIM host (ops/EMAIL.md uses mailo._domainkey), not at ${domain}.`,
    );
  }
  return { failed, output: lines.join('\n') };
}

/** Resolve DKIM selector CNAMEs and report apex vs Mailgun targets. */
export async function runCheckMailDns({
  domain = DEFAULT_DOMAIN,
  selectors = DEFAULT_SELECTORS,
  dryRun = false,
  resolveCname = defaultResolveCname,
} = {}) {
  if (dryRun) {
    const names = selectors
      .map((selector) => `${selector}._domainkey.${domain}`)
      .join(', ');
    return {
      exitCode: 0,
      output: `dry-run: check mail-dns — resolve CNAME ${names}`,
    };
  }
  const results = [];
  for (const selector of selectors) {
    const name = `${selector}._domainkey.${domain}`;
    const targets = await resolveCname(name);
    const target = targets[0] ?? '';
    const classified = classifyDkimTarget(target, domain);
    results.push({
      selector,
      target,
      ...classified,
    });
  }
  const summary = formatMailDnsReport(results, { domain });
  return {
    exitCode: summary.failed > 0 ? 1 : 0,
    output: summary.output,
  };
}
