import { describe, expect, it, vi } from 'vitest';

import type { TFunction } from '@tahti-player/i18n';

import {
  RELEASE_TYPE_LABEL_KEYS,
  releaseStateLabel,
  releaseTypeLabel,
} from './releaseLabels';

describe('releaseLabels', () => {
  const t = vi.fn((key: string) => `t:${key}`) as unknown as TFunction<'web'>;

  it('translates known release types', () => {
    expect(releaseTypeLabel('ALBUM', t)).toBe(
      `t:${RELEASE_TYPE_LABEL_KEYS.ALBUM}`,
    );
    expect(releaseTypeLabel('EP', t)).toBe(`t:${RELEASE_TYPE_LABEL_KEYS.EP}`);
    expect(releaseTypeLabel('REMIX', t)).toBe(
      `t:${RELEASE_TYPE_LABEL_KEYS.REMIX}`,
    );
  });

  it('formats unknown release types in sentence case', () => {
    expect(releaseTypeLabel('LIVE_BOOTLEG', t)).toBe('Live bootleg');
    expect(releaseTypeLabel('DEMO', t)).toBe('Demo');
  });

  it('translates known release states and sentence-cases unknown ones', () => {
    expect(releaseStateLabel('DRAFT', t)).toBe('t:releaseLabels.stateDraft');
    expect(releaseStateLabel('SCHEDULED', t)).toBe(
      't:releaseLabels.stateScheduled',
    );
    expect(releaseStateLabel('PUBLISHED', t)).toBe(
      't:releaseLabels.statePublished',
    );
    expect(releaseStateLabel('ARCHIVED_LATER', t)).toBe('Archived later');
  });
});
