import { describe, expect, it, vi } from 'vitest';

import type { TFunction } from '@tahti-player/i18n';

import { visualizerModeLabel } from './visualizerModeLabel';

describe('visualizerModeLabel', () => {
  it('translates visualizer modes using their i18n keys', () => {
    const t = vi.fn(
      (key: string) => `translated:${key}`,
    ) as unknown as TFunction<'web'>;

    expect(visualizerModeLabel(t, 'oscilloscope')).toBe(
      'translated:visualizerModeLabelBatch36.oscilloscope',
    );
    expect(visualizerModeLabel(t, 'landscape-chrome')).toBe(
      'translated:visualizerModeLabelBatch36.landscapeChrome',
    );
    expect(visualizerModeLabel(t, 'landscape-ferrofluid')).toBe(
      'translated:visualizerModeLabelBatch36.landscapeFerrofluid',
    );
  });
});
