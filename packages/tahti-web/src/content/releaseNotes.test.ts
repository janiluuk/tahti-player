import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { RELEASE_NOTES, type ReleaseNoteSectionId } from './releaseNotes';

const SECTION_IDS: ReleaseNoteSectionId[] = [
  'listen',
  'studio',
  'library',
  'settings',
  'admin',
  'desktop',
  'platform',
];

const packageVersion = (
  JSON.parse(
    readFileSync(resolve(__dirname, '../../package.json'), 'utf8'),
  ) as { version: string }
).version;

const versionParts = (version: string) => version.split('.').map(Number);

const compareVersions = (a: string, b: string) => {
  const left = versionParts(a);
  const right = versionParts(b);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
};

describe('RELEASE_NOTES', () => {
  it('is not empty', () => {
    expect(RELEASE_NOTES.length).toBeGreaterThan(0);
  });

  it('uses unique ids that match the cycle end date', () => {
    const ids = RELEASE_NOTES.map((note) => note.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const note of RELEASE_NOTES) {
      expect(note.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(note.id).toBe(note.date);
      expect(note.period.trim()).not.toBe('');
    }
  });

  it('lists entries newest first by date', () => {
    const dates = RELEASE_NOTES.map((note) => note.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it('lists versions newest first where they are set', () => {
    const versions = RELEASE_NOTES.flatMap((note) =>
      note.version ? [note.version] : [],
    );
    for (const version of versions) {
      expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    }
    for (let i = 1; i < versions.length; i += 1) {
      expect(compareVersions(versions[i - 1], versions[i])).toBeGreaterThan(0);
    }
  });

  it('only uses the known sections with a label and highlights', () => {
    for (const note of RELEASE_NOTES) {
      expect(note.sections.length).toBeGreaterThan(0);
      const sectionKeys = note.sections.map(
        (section) => `${section.id}:${section.label}`,
      );
      expect(new Set(sectionKeys).size).toBe(sectionKeys.length);
      for (const section of note.sections) {
        expect(SECTION_IDS).toContain(section.id);
        expect(section.label.trim()).not.toBe('');
        expect(section.highlights.length).toBeGreaterThan(0);
        for (const highlight of section.highlights) {
          expect(highlight.trim()).not.toBe('');
        }
      }
    }
  });

  it('has a newest entry whose version matches the tahti-web package', () => {
    expect(RELEASE_NOTES[0].version).toBe(packageVersion);
  });
});
