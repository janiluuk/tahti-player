import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import allowlist from './hardcodedStrings.allowlist.json';

const SRC = join(__dirname, '..');
const ALLOWLIST_PATH = join(__dirname, 'hardcodedStrings.allowlist.json');
const SCANNED_DIRS = ['api', 'lib', 'hooks', 'views/studio'];

const SKIPPED_FILE = /\.test\.|\.stories\.|mock|fixture|\.d\.ts$/i;
const SKIPPED_LINE =
  /^\s*(?:\/\/|\/\*|\*|import\b|export \* from|} from ')|className|console\./;
const LITERAL = /(['"`])((?:\\.|(?!\1).)*?)\1/g;
/** A capitalised word, a space, then another word or a placeholder. */
const SENTENCE = /^[A-Z][\p{L}’'.-]* +(?:[\p{L}\p{N}]|\$\{)/u;

function findHardcodedStrings(source: string): string[] {
  const found: string[] = [];
  for (const line of source.split('\n')) {
    if (SKIPPED_LINE.test(line)) {
      continue;
    }
    for (const match of line.matchAll(LITERAL)) {
      const text = match[2] ?? '';
      if (SENTENCE.test(text)) {
        found.push(text);
      }
    }
  }
  return found;
}

function scan(): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const dir of SCANNED_DIRS) {
    const files = readdirSync(join(SRC, dir), {
      recursive: true,
      encoding: 'utf8',
    })
      .filter((file) => /\.tsx?$/.test(file) && !SKIPPED_FILE.test(file))
      .sort();
    for (const file of files) {
      const strings = [
        ...new Set(
          findHardcodedStrings(readFileSync(join(SRC, dir, file), 'utf8')),
        ),
      ].sort();
      if (strings.length > 0) {
        result[`${dir}/${file.split('\\').join('/')}`] = strings;
      }
    }
  }
  return result;
}

describe('findHardcodedStrings', () => {
  it('flags a capitalised multi-word literal', () => {
    expect(findHardcodedStrings(`return { error: 'Could not save' };`)).toEqual(
      ['Could not save'],
    );
    expect(findHardcodedStrings('label: `Played ${count} times`,')).toEqual([
      'Played ${count} times',
    ]);
  });

  it('ignores keys, single words, class names, imports and comments', () => {
    const source = [
      `i18n.t('web:apiErrors.saveFailed');`,
      `const kind = 'Active';`,
      `<div className="Flex items-center" />`,
      `import { Button } from '@tahti-player/ui';`,
      `// Could not save the thing`,
      ` * Says why it failed.`,
      `console.warn('Playback failed for real');`,
    ].join('\n');
    expect(findHardcodedStrings(source)).toEqual([]);
  });
});

/**
 * User-facing text in api/, lib/ and hooks/ goes through `i18n.t` (or a
 * `t` passed in). The allowlist holds what predates the guard plus text that
 * is not UI copy (mock data, brand names, protocol messages, MCP tool
 * descriptions). Shrink it; don't grow it. To rebuild it after removing
 * strings: `UPDATE_HARDCODED_ALLOWLIST=1 pnpm vitest run src/lib/hardcodedStrings.test.ts`.
 */
describe('hard-coded strings in api, lib and hooks', () => {
  const found = scan();

  if (process.env.UPDATE_HARDCODED_ALLOWLIST === '1') {
    writeFileSync(ALLOWLIST_PATH, `${JSON.stringify(found, null, 2)}\n`);
  }

  const allowed = allowlist as Record<string, string[]>;

  it('has no new capitalised multi-word literal', () => {
    const added = Object.entries(found).flatMap(([file, strings]) =>
      strings
        .filter((text) => !allowed[file]?.includes(text))
        .map((text) => `${file}: ${text}`),
    );
    expect(added).toEqual([]);
  });

  it('lists only strings that are still there', () => {
    const stale = Object.entries(allowed).flatMap(([file, strings]) =>
      strings
        .filter((text) => !found[file]?.includes(text))
        .map((text) => `${file}: ${text}`),
    );
    expect(stale).toEqual([]);
  });
});
