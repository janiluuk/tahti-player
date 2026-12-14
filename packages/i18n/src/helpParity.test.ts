import { describe, expect, it } from 'vitest';

import en_US from './locales/en_US.json';
import fi_FI from './locales/fi_FI.json';
import help_en_US from './locales/help/en_US.json';
import help_fi_FI from './locales/help/fi_FI.json';

type Leaves = Map<string, unknown>;

function collectLeaves(value: unknown, prefix = '', into: Leaves = new Map()) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, nested] of Object.entries(
      value as Record<string, unknown>,
    )) {
      collectLeaves(nested, prefix ? `${prefix}.${key}` : key, into);
    }
  } else if (prefix) {
    into.set(prefix, value);
  }
  return into;
}

function isHelpOrForArtistsKey(path: string): boolean {
  const [root, namespace = ''] = path.split('.');
  if (root === 'help') {
    return true;
  }
  if (root !== 'web') {
    return false;
  }
  return (
    namespace.startsWith('help') ||
    namespace.startsWith('routes-help') ||
    path.toLowerCase().includes('forartists')
  );
}

function isFilled(value: unknown): boolean {
  if (typeof value === 'string') {
    return value.trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0 && value.every(isFilled);
  }
  return false;
}

describe('Help and For artists Finnish parity', () => {
  const english = collectLeaves({ ...en_US, help: help_en_US });
  const finnish = collectLeaves({ ...fi_FI, help: help_fi_FI });
  const keys = [...english.keys()].filter(isHelpOrForArtistsKey);

  it('finds the Help and For artists keys it is meant to guard', () => {
    expect(keys.length).toBeGreaterThan(40);
    expect(keys).toContain('help.helpHub.hubHeading');
    expect(keys).toContain('web.seo.forArtists');
  });

  it('has a non-empty Finnish value for every English key', () => {
    const missing = keys.filter((key) => !isFilled(finnish.get(key)));
    expect(missing).toEqual([]);
  });

  it('keeps interpolation placeholders in the Finnish value', () => {
    const placeholders = (text: string) =>
      (text.match(/\{\{\s*\w+\s*\}\}/g) ?? []).sort();
    const broken = keys.filter((key) => {
      const source = english.get(key);
      const target = finnish.get(key);
      return (
        typeof source === 'string' &&
        typeof target === 'string' &&
        placeholders(source).join() !== placeholders(target).join()
      );
    });
    expect(broken).toEqual([]);
  });
});
