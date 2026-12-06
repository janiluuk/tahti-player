import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { playerRoot, resolveOrgRoot } from '../paths.mjs';

export const REGISTRY_REPO = 'janiluuk/tahti-registry';
export const THEME_SECRET_ENV = 'TAHTI_REGISTRY_THEME_TOKEN';

function resolveRegistryRoot(root = playerRoot()) {
  const sibling = join(root, '..', 'tahti-registry');
  if (existsSync(join(sibling, 'themes'))) {
    return sibling;
  }
  return null;
}

/**
 * Dry-run plan for opening a community theme PR against tahti-registry.
 * Never prints or requires the GitHub token — that stays owner-side.
 */
export function runRegistryThemePrPrep({ dryRun = true } = {}) {
  const root = playerRoot();
  const lines = [
    'Theme → tahti-registry PR prep',
    dryRun
      ? 'mode: dry-run (plan only; no GitHub API calls, no secrets)'
      : 'mode: plan (still no API calls; provision the secret separately)',
  ];

  const org = resolveOrgRoot();
  lines.push(
    existsSync(org)
      ? `tahti-org: ${org}`
      : `tahti-org: missing at ${org} (clone sibling or set TAHTI_ORG_ROOT)`,
  );

  const registry = resolveRegistryRoot(root);
  lines.push(
    registry
      ? `tahti-registry: ${registry}`
      : 'tahti-registry: missing sibling checkout (clone janiluuk/tahti-registry next to this repo)',
  );

  lines.push(
    '',
    'Owner steps (secret stays out of this CLI):',
    `1. Create a fine-grained PAT or GitHub App install that can open PRs on ${REGISTRY_REPO}.`,
    `2. Store it as ${THEME_SECRET_ENV} (or the worker secret the API approve path already documents) on the Swarm / CI host only.`,
    '3. Do not commit the token; do not paste it into chat or agent logs.',
    '',
    'Dry-run validation without the secret:',
    '- Confirm sibling ../tahti-registry has themes/ and runs its theme validators (`pnpm validate` / theme check in that repo).',
    '- Confirm docs/agent/REGISTRY.md theme checklist matches the PR shape (themes/<id>/ + regenerated themes.json).',
    '- Approve a theme in Admin → Moderation → Themes only after the worker can read the secret; until then the approve action is a no-op for the PR.',
    '',
    'Expected PR contents (no invented DTOs):',
    '- New or updated folder under themes/<slug>/ with the theme CSS / tokens the gallery already serves.',
    '- Regenerated themes.json catalog entry (name, author, version, download path).',
    `- Target branch: a short-lived feat/theme-<slug> against ${REGISTRY_REPO} master.`,
  );

  return { exitCode: 0, output: lines.join('\n') };
}
