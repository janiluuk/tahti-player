import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { CHANNEL_SCHEME_TEXT_CLASS } from './channelSchemeText';

describe('CHANNEL_SCHEME_TEXT_CLASS', () => {
  it('hands tinted badges back the theme text colour', () => {
    expect(CHANNEL_SCHEME_TEXT_CLASS.split(' ')).toContain(
      'tahti-channel-scheme',
    );
    const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');
    expect(css).toMatch(
      /\.tahti-channel-scheme \[class\*='var\(--background\)\)\]'\] \{\s*--color-foreground: var\(--foreground\);/,
    );
  });
});
