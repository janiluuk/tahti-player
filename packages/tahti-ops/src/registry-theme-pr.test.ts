import { describe, expect, it } from 'vitest';

import {
  REGISTRY_REPO,
  runRegistryThemePrPrep,
  THEME_SECRET_ENV,
} from './commands/registry-theme-pr.mjs';

describe('runRegistryThemePrPrep', () => {
  it('prints a dry-run plan without requiring secrets', () => {
    const result = runRegistryThemePrPrep({ dryRun: true });
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('dry-run');
    expect(result.output).toContain(REGISTRY_REPO);
    expect(result.output).toContain(THEME_SECRET_ENV);
    expect(result.output).not.toMatch(/ghp_|github_pat_/i);
  });
});
