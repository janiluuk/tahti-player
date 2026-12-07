import { describe, expect, it } from 'vitest';

import type { TrackComment } from '../api/types';
import { threadComments } from './commentThreads';

const c = (id: string, parentId?: string): TrackComment => ({
  id,
  body: id,
  authorUsername: 'a',
  authorDisplayName: 'A',
  authorAvatarUrl: null,
  createdAt: '2026-12-07T10:00:00.000Z',
  parentId: parentId ?? null,
});

describe('threadComments', () => {
  it('puts replies under their comment and keeps orphans visible', () => {
    const threads = threadComments([
      c('q'),
      c('x'),
      c('r1', 'q'),
      c('r2', 'q'),
      c('o', 'gone'),
    ]);
    expect(
      threads.map((t) => [t.comment.id, t.replies.map((r) => r.id)]),
    ).toEqual([
      ['q', ['r1', 'r2']],
      ['x', []],
      ['o', []],
    ]);
  });
});
